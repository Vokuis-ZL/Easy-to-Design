import fs from "node:fs"
import path from "node:path"

const registry = []
const stack = []
const beforeAlls = []
const afterAlls = []
const beforeEachs = []
const afterEachs = []

let currentFile = ""
let snapshots = {}
let snapPath = ""
let snapshotDirty = false
let updateMode = false

export function __setFile(file) {
  currentFile = file
  snapPath = path.join("src", "__snapshots__", path.basename(file).replace(/\.(ts|tsx)$/, "") + ".snap.json")
  try {
    snapshots = JSON.parse(fs.readFileSync(snapPath, "utf8"))
  } catch {
    snapshots = {}
  }
  snapshotDirty = false
}

export function __setUpdate(on) {
  updateMode = !!on
}

export function __flush() {
  if (!snapshotDirty) return false
  fs.mkdirSync(path.dirname(snapPath), { recursive: true })
  fs.writeFileSync(snapPath, JSON.stringify(snapshots, null, 2) + "\n")
  snapshotDirty = false
  return true
}

export function __reset() {
  registry.length = 0
  stack.length = 0
  beforeAlls.length = 0
  afterAlls.length = 0
  beforeEachs.length = 0
  afterEachs.length = 0
}

export function __registry() {
  return registry
}

export function __hooks() {
  return { beforeAlls, afterAlls, beforeEachs, afterEachs }
}

export function describe(name, fn) {
  stack.push(String(name))
  try {
    fn()
  } finally {
    stack.pop()
  }
}
describe.skip = () => {}
describe.only = describe

export function it(name, fn) {
  registry.push({ path: [...stack], name: String(name), fn, file: currentFile })
}
it.each = (cases) => (name, fn) => {
  cases.forEach((c, i) => {
    const label = String(name).includes("%s")
      ? String(name).replace("%s", typeof c === "object" ? JSON.stringify(c) : String(c))
      : String(name) + " #" + (i + 1)
    registry.push({ path: [...stack], name: label, fn: () => fn(c), file: currentFile })
  })
}
it.skip = () => {}
it.only = it

export function beforeAll(fn) {
  beforeAlls.push(fn)
}
export function afterAll(fn) {
  afterAlls.push(fn)
}
export function beforeEach(fn) {
  beforeEachs.push(fn)
}
export function afterEach(fn) {
  afterEachs.push(fn)
}

const isPrimitive = (v) => v === null || (typeof v !== "object" && typeof v !== "function")

function deepEqual(a, b, seen = new Set()) {
  if (Object.is(a, b)) return true
  if (isPrimitive(a) || isPrimitive(b)) return false
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const key = a
  if (seen.has(key)) return true
  seen.add(key)
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  for (const k of ka) {
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false
    if (!deepEqual(a[k], b[k], seen)) return false
  }
  return true
}

const show = (v) => {
  if (typeof v === "string") return JSON.stringify(v.length > 160 ? v.slice(0, 160) + "…" : v)
  try {
    const s = JSON.stringify(v)
    return s && s.length > 200 ? s.slice(0, 200) + "…" : String(s)
  } catch {
    return String(v)
  }
}

class AssertionError extends Error {}

const assert = (cond, message) => {
  if (!cond) throw new AssertionError(message)
}

function makeMatchers(received, negated, label) {
  const fail = (msg) => {
    throw new AssertionError((negated ? "预期不成立但成立：" : "") + (label ? label + " " : "") + msg)
  }
  const pass = (cond, msg) => {
    if (negated ? cond : !cond) fail(msg)
  }
  return {
    toBe: (expected) => pass(Object.is(received, expected), "toBe 期望 " + show(expected) + "，实际 " + show(received)),
    toEqual: (expected) => pass(deepEqual(received, expected), "toEqual 期望 " + show(expected) + "，实际 " + show(received)),
    toContain: (expected) => {
      const ok =
        typeof received === "string"
          ? received.includes(expected)
          : Array.isArray(received)
            ? received.some((x) => deepEqual(x, expected))
            : false
      pass(ok, "toContain 期望包含 " + show(expected) + "，实际 " + show(received))
    },
    toMatch: (expected) => {
      const re = expected instanceof RegExp ? expected : new RegExp(String(expected))
      pass(typeof received === "string" && re.test(received), "toMatch " + String(re) + "，实际 " + show(received))
    },
    toBeTruthy: () => pass(!!received, "期望为真，实际 " + show(received)),
    toBeFalsy: () => pass(!received, "期望为假，实际 " + show(received)),
    toBeNull: () => pass(received === null, "期望 null，实际 " + show(received)),
    toBeUndefined: () => pass(received === undefined, "期望 undefined，实际 " + show(received)),
    toBeDefined: () => pass(received !== undefined, "期望已定义，实际 undefined"),
    toHaveLength: (n) => pass(received != null && received.length === n, "期望长度 " + n + "，实际 " + show(received && received.length)),
    toBeGreaterThan: (n) => pass(received > n, "期望 > " + n + "，实际 " + show(received)),
    toBeGreaterThanOrEqual: (n) => pass(received >= n, "期望 >= " + n + "，实际 " + show(received)),
    toBeLessThan: (n) => pass(received < n, "期望 < " + n + "，实际 " + show(received)),
    toBeLessThanOrEqual: (n) => pass(received <= n, "期望 <= " + n + "，实际 " + show(received)),
    toBeCloseTo: (n, digits = 2) => {
      const d = Math.abs(received - n)
      pass(d < Math.pow(10, -digits) / 2, "期望约等于 " + n + "（" + digits + " 位），实际 " + show(received))
    },
    toHaveBeenCalled: () => {
      const calls = received && received.mock && received.mock.calls
      pass(Array.isArray(calls) && calls.length > 0, "期望被调用，实际调用次数 " + (calls ? calls.length : 0))
    },
    toHaveBeenCalledTimes: (n) => {
      const calls = received && received.mock && received.mock.calls
      pass(Array.isArray(calls) && calls.length === n, "期望调用 " + n + " 次，实际 " + (calls ? calls.length : 0))
    },
    toHaveBeenCalledWith: (...args) => {
      const calls = (received && received.mock && received.mock.calls) || []
      pass(
        calls.some((c) => deepEqual(c, args)),
        "期望以 " + show(args) + " 调用，实际 " + show(calls),
      )
    },
    toMatchSnapshot: () => {
      const storeKey = snapshotKey()
      const prev = snapshots[storeKey]
      if (prev === undefined || updateMode) {
        snapshots[storeKey] = received
        snapshotDirty = true
        return
      }
      pass(deepEqual(prev, received), "快照不一致：" + storeKey + "\n  已存：" + show(prev) + "\n  当前：" + show(received))
    },
  }
}

function snapshotKey() {
  return currentTestName
}

let currentTestName = ""

export function expect(received) {
  const positive = makeMatchers(received, false, currentTestName)
  const negative = makeMatchers(received, true, currentTestName)
  return new Proxy(positive, {
    get(target, prop) {
      if (prop === "not") return negative
      if (prop === "rejects") {
        return {
          toThrow: async (expected) => {
            let threw = null
            try {
              await received
            } catch (e) {
              threw = e
            }
            assert(threw !== null, "期望 Promise 被拒绝，但它被兑现了")
            if (expected !== undefined) {
              const msg = String(threw && threw.message ? threw.message : threw)
              const ok = expected instanceof RegExp ? expected.test(msg) : msg.includes(String(expected))
              assert(ok, "拒绝原因不匹配：" + msg)
            }
          },
          toMatchObject: async (expected) => {
            let threw = null
            try {
              await received
            } catch (e) {
              threw = e
            }
            assert(threw !== null, "期望 Promise 被拒绝，但它被兑现了")
            for (const [k, v] of Object.entries(expected)) {
              assert(deepEqual(threw[k], v), "拒绝对象字段 " + k + " 期望 " + show(v) + "，实际 " + show(threw[k]))
            }
          },
          toEqual: async (expected) => {
            let threw = null
            try {
              await received
            } catch (e) {
              threw = e
            }
            assert(threw !== null, "期望 Promise 被拒绝，但它被兑现了")
            assert(deepEqual(threw, expected), "拒绝值期望 " + show(expected) + "，实际 " + show(threw))
          },
        }
      }
      if (prop === "resolves") {
        return {
          toEqual: async (expected) => {
            const v = await received
            assert(deepEqual(v, expected), "期望 " + show(expected) + "，实际 " + show(v))
          },
          toBe: async (expected) => {
            const v = await received
            assert(Object.is(v, expected), "期望 " + show(expected) + "，实际 " + show(v))
          },
        }
      }
      if (prop === "toThrow") {
        return (expected) => {
          let threw = null
          try {
            received()
          } catch (e) {
            threw = e
          }
          assert(threw !== null, "期望函数抛错，但它正常返回")
          if (expected !== undefined) {
            const msg = String(threw && threw.message ? threw.message : threw)
            const ok = expected instanceof RegExp ? expected.test(msg) : msg.includes(String(expected))
            assert(ok, "错误信息不匹配：" + msg)
          }
        }
      }
      return target[prop]
    },
  })
}

export function setCurrentTest(name) {
  currentTestName = name
}

export const vi = {
  fn: (impl) => {
    const f = (...args) => {
      f.mock.calls.push(args)
      if (impl) return impl(...args)
    }
    f.mock = { calls: [] }
    return f
  },
  spyOn: () => {
    throw new Error("spyOn 未在本地测试通道中实现")
  },
}

export default { describe, it, expect, vi }
