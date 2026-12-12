import { describe, expect, it } from "vitest"
import {
  loadTokenTotal,
  saveTokenTotal,
  TOKEN_TOTAL_KEY,
  ZERO_USAGE,
  PRICE_AS_OF,
  PRICE_TABLE,
  addUsage,
  cacheHitRate,
  costOf,
  formatTokens,
  formatUsd,
  priceOf,
  promptTokens,
  statsFor,
  totalTokens,
  usageFromPayload,
  type PriceEntry,
} from "./token-stats"

/** DeepSeek 高峰价的一行（与内置表逐字对齐，测试不依赖具体模型名的存活） */
const DS: PriceEntry = { vendor: "deepseek", per: 1_000_000, input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0 }

/**
 * 差 1000 倍的判别器：归一化没做时整条账单会差 1000 倍。
 *  单价必须是**同一批 token 按每 1K 记的价**（即每 1M 价 ÷ 1000），
 * 与 DS 逐桶等价 —— 只改 `per` 不改单价的话，两行算出来的钱天然差 1000 倍，
 * 测的就不是「归一」而是「两个不相干的价」。
 */
const PER_K: PriceEntry = { vendor: "test", per: 1_000, input: 0.0003, output: 0.0012, cacheRead: 0.000006, cacheWrite: 0 }

describe("usageFromPayload · DeepSeek", () => {
  const PAYLOAD = {
    usage: { prompt_tokens: 900, completion_tokens: 100, prompt_cache_hit_tokens: 800, prompt_cache_miss_tokens: 100 },
  }

  it("命中与未命中是并列两桶，直接取不���做减法", () => {
    expect(usageFromPayload(PAYLOAD)).toEqual({ input: 100, cacheRead: 800, cacheWrite: 0, output: 100 })
  })

  it("提示词总数 = 命中 + 未命中（900，不是 1700）", () => {
    expect(promptTokens(usageFromPayload(PAYLOAD))).toBe(900)
  })

  it("全命中（miss=0）不会退化成「prompt_tokens 全算未命中」", () => {
    const u = usageFromPayload({ usage: { prompt_tokens: 900, completion_tokens: 10, prompt_cache_hit_tokens: 900, prompt_cache_miss_tokens: 0 } })
    expect(u.input).toBe(0)
    expect(u.cacheRead).toBe(900)
  })

  it("全未命中（hit=0）同理", () => {
    const u = usageFromPayload({ usage: { prompt_tokens: 900, completion_tokens: 10, prompt_cache_hit_tokens: 0, prompt_cache_miss_tokens: 900 } })
    expect(u.cacheRead).toBe(0)
    expect(u.input).toBe(900)
  })
})

describe("usageFromPayload · OpenAI / Gemini（cached 是子集，要减）", () => {
  it("OpenAI：cached_tokens 从 prompt_tokens 里减掉", () => {
    const u = usageFromPayload({ usage: { prompt_tokens: 1200, completion_tokens: 200, prompt_tokens_details: { cached_tokens: 1024 } } })
    expect(u).toEqual({ input: 176, cacheRead: 1024, cacheWrite: 0, output: 200 })
  })

  it("Gemini：cachedContentTokenCount 从 promptTokenCount 里减掉", () => {
    const u = usageFromPayload({ usageMetadata: { promptTokenCount: 696219, candidatesTokenCount: 214, cachedContentTokenCount: 696190 } })
    expect(u.input).toBe(29)
    expect(u.cacheRead).toBe(696190)
    expect(u.output).toBe(214)
  })

  it("无任何缓存字段时，prompt 全算未命中（不是 0）", () => {
    expect(usageFromPayload({ usage: { prompt_tokens: 500, completion_tokens: 20 } })).toEqual({ input: 500, cacheRead: 0, cacheWrite: 0, output: 20 })
  })
})

describe("usageFromPayload · Anthropic（缓存读写在 input_tokens 之外，不减）", () => {
  it("cache_read / cache_creation 直接成桶，input_tokens 原样保留", () => {
    const u = usageFromPayload({ usage: { input_tokens: 300, output_tokens: 50, cache_read_input_tokens: 5000, cache_creation_input_tokens: 1200 } })
    expect(u).toEqual({ input: 300, cacheRead: 5000, cacheWrite: 1200, output: 50 })
  })

  it("提示词总数 = 300 + 5000 + 1200", () => {
    expect(promptTokens(usageFromPayload({ usage: { input_tokens: 300, output_tokens: 50, cache_read_input_tokens: 5000, cache_creation_input_tokens: 1200 } }))).toBe(6500)
  })
})

describe("usageFromPayload · 容错", () => {
  it("取不到 usage 就是全 0，不抛", () => {
    for (const bad of [null, undefined, {}, { usage: null }, { usage: "x" }, "nope", 42]) {
      expect(usageFromPayload(bad)).toEqual({ input: 0, cacheRead: 0, cacheWrite: 0, output: 0 })
    }
  })

  it("负数 / NaN / 字符串数字都归零", () => {
    expect(usageFromPayload({ usage: { prompt_tokens: -5, completion_tokens: "abc" } })).toEqual({ input: 0, cacheRead: 0, cacheWrite: 0, output: 0 })
  })
})

describe("costOf · DeepSeek 缓存命中 vs 未命中", () => {
  it("同一批 token，全部命中比全部未命中便宜两个数量级", () => {
    const hit = costOf({ input: 0, cacheRead: 1_000_000, cacheWrite: 0, output: 0 }, DS)
    const miss = costOf({ input: 1_000_000, cacheRead: 0, cacheWrite: 0, output: 0 }, DS)
    expect(hit.total).toBeCloseTo(0.006, 10)
    expect(miss.total).toBeCloseTo(0.3, 10)
    // 内置价里命中价是未命中价的 1/50 —— 这条会随价格更新而变，
    // 所以只断言「严格便宜一个数量级以上」，不写死倍数
    expect(miss.total / hit.total).toBeGreaterThan(10)
  })

  it("混合桶按各自单价分别计价，不是拿总量乘一个价", () => {
    const c = costOf({ input: 100_000, cacheRead: 800_000, cacheWrite: 0, output: 50_000 }, DS)
    expect(c.input).toBeCloseTo(100_000 * 0.3 / 1_000_000, 12)
    expect(c.cacheRead).toBeCloseTo(800_000 * 0.006 / 1_000_000, 12)
    expect(c.output).toBeCloseTo(50_000 * 1.2 / 1_000_000, 12)
    expect(c.total).toBeCloseTo(c.input + c.cacheRead + c.output, 12)
  })

  it("DeepSeek 写入缓存不计费（cacheWrite: 0）", () => {
    expect(costOf({ input: 0, cacheRead: 0, cacheWrite: 1_000_000, output: 0 }, DS).total).toBe(0)
  })
})

describe("costOf · 计价单位归一", () => {
  it("per=1K 的行与等价的 per=1M 行算出同一个数", () => {
    const u = { input: 5000, cacheRead: 20_000, cacheWrite: 0, output: 3000 }
    const a = costOf(u, { ...DS, per: 1_000_000, input: 0.3 })
    const b = costOf(u, { ...PER_K, input: 0.0003 })
    expect(b.total).toBeCloseTo(a.total, 12)
  })

  it("per 漏除会差 1000 倍 —— 断言锁住归一这一步真的在跑", () => {
    const u = { input: 1_000_000, cacheRead: 0, cacheWrite: 0, output: 0 }
    expect(costOf(u, PER_K).total).toBeCloseTo(0.3, 10)
    // 反证：不做除法就会得到 300
    expect(costOf(u, PER_K).total).not.toBeCloseTo(300, 6)
  })

  it("per=0 不会除零", () => {
    expect(Number.isFinite(costOf({ input: 100, cacheRead: 0, cacheWrite: 0, output: 0 }, { ...DS, per: 0 }).total)).toBe(true)
  })
})

describe("costOf · null 单价回落", () => {
  const p: PriceEntry = { vendor: "x", per: 1_000_000, input: 2, output: 4, cacheRead: null, cacheWrite: null }

  it("cacheRead 为 null 按输入价计（不是 0）", () => {
    expect(costOf({ input: 0, cacheRead: 1_000_000, cacheWrite: 0, output: 0 }, p).cacheRead).toBeCloseTo(2, 10)
  })

  it("cacheWrite 为 null 按输入价计", () => {
    expect(costOf({ input: 0, cacheRead: 0, cacheWrite: 1_000_000, output: 0 }, p).cacheWrite).toBeCloseTo(2, 10)
  })
})

describe("priceOf", () => {
  it("精确命中", () => {
    expect(priceOf("gpt-4o-mini")?.vendor).toBe("openai")
    expect(priceOf("deepseek-chat")?.vendor).toBe("deepseek")
  })

  it("最长前缀：gpt-4o-mini 不能命中 gpt-4o 的价", () => {
    expect(priceOf("gpt-4o-mini")?.input).not.toBe(priceOf("gpt-4o")?.input)
  })

  it("带日期后缀的模型 id 仍能命中", () => {
    expect(priceOf("gpt-4o-2024-08-06")?.vendor).toBe("openai")
    expect(priceOf("deepseek-reasoner-20260101")?.vendor).toBe("deepseek")
  })

  it("大小写不敏感（厂商返回的 id 大小写不保证一致）", () => {
    expect(priceOf("GPT-4O-MINI")?.vendor).toBe("openai")
  })

  it("表里没有 / 空串 → null，不是随便挑一行", () => {
    expect(priceOf("qwen3-8b-local")).toBeNull()
    expect(priceOf("")).toBeNull()
    expect(priceOf("   ")).toBeNull()
  })
})

describe("内置价格表的数据质量", () => {
  it("每行都有正单价、正 per、厂商名", () => {
    for (const [model, p] of Object.entries(PRICE_TABLE)) {
      expect(model.length, model).toBeGreaterThan(0)
      expect(p.per, model).toBeGreaterThan(0)
      expect(p.input, model).toBeGreaterThanOrEqual(0)
      expect(p.output, model).toBeGreaterThan(0)
      expect(p.vendor.length, model).toBeGreaterThan(0)
      if (p.cacheRead !== null) expect(p.cacheRead, model).toBeGreaterThanOrEqual(0)
      if (p.cacheWrite !== null) expect(p.cacheWrite, model).toBeGreaterThanOrEqual(0)
    }
  })

  it("缓存读不应比未命中更贵（读缓存永远比重新算便宜）", () => {
    for (const [model, p] of Object.entries(PRICE_TABLE)) {
      if (p.cacheRead === null) continue
      expect(p.cacheRead, model).toBeLessThan(p.input)
    }
  })

  it("PRICE_AS_OF 是 ISO 日期 —— 价格表不带日期就是在骗人", () => {
    expect(PRICE_AS_OF).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe("statsFor", () => {
  it("表里没有的模型 → cost 为 null（不是 $0）", () => {
    const v = statsFor({ input: 1000, cacheRead: 0, cacheWrite: 0, output: 100 }, "my-local-llm")
    expect(v.price).toBeNull()
    expect(v.cost).toBeNull()
    expect(formatUsd(v.cost?.total)).toBe("—")
  })

  it("命中的模型带回价格与日期", () => {
    const v = statsFor({ input: 1_000_000, cacheRead: 0, cacheWrite: 0, output: 0 }, "deepseek-chat")
    expect(v.cost).not.toBeNull()
    expect(v.asOf).toBe(PRICE_AS_OF)
  })
})

describe("addUsage / 比率", () => {
  it("累加四条桶", () => {
    expect(addUsage({ input: 1, cacheRead: 2, cacheWrite: 3, output: 4 }, { input: 10, cacheRead: 20, cacheWrite: 30, output: 40 })).toEqual({
      input: 11,
      cacheRead: 22,
      cacheWrite: 33,
      output: 44,
    })
  })

  it("负数不把总数拉小", () => {
    expect(addUsage({ input: 10, cacheRead: 0, cacheWrite: 0, output: 0 }, { input: -999, cacheRead: NaN, cacheWrite: 0, output: 5 }).input).toBe(10)
  })

  it("命中率：全命中 1，全未命中 0，空提示词 0（不是 NaN）", () => {
    expect(cacheHitRate({ input: 0, cacheRead: 100, cacheWrite: 0, output: 0 })).toBe(1)
    expect(cacheHitRate({ input: 100, cacheRead: 0, cacheWrite: 0, output: 0 })).toBe(0)
    expect(cacheHitRate({ input: 0, cacheRead: 0, cacheWrite: 0, output: 0 })).toBe(0)
  })

  it("totalTokens = 提示词 + 输出", () => {
    const u = { input: 100, cacheRead: 200, cacheWrite: 300, output: 400 }
    expect(totalTokens(u)).toBe(promptTokens(u) + 400)
  })
})

describe("formatTokens", () => {
  it("按量级换档，带不带小数随位数", () => {
    expect(formatTokens(0)).toBe("0")
    expect(formatTokens(999)).toBe("999")
    expect(formatTokens(1000)).toBe("1.0k")
    expect(formatTokens(1234)).toBe("1.2k")
    expect(formatTokens(99_999)).toBe("100k")
    expect(formatTokens(1_234_567)).toBe("1.2M")
    expect(formatTokens(12_345_678)).toBe("12M")
  })

  it("负数与 NaN 归零，不显示 NaN", () => {
    expect(formatTokens(-5)).toBe("0")
    expect(formatTokens(NaN)).toBe("0")
  })
})

describe("formatUsd", () => {
  it("极小的费用不能被压成 $0.00（那是谎称免费）", () => {
    expect(formatUsd(0.00005)).toBe("<$0.0001")
    expect(formatUsd(0.00001)).not.toBe("$0.00")
  })

  it("真的 0 显示 $0，null 显示 —", () => {
    expect(formatUsd(0)).toBe("$0")
    expect(formatUsd(null)).toBe("—")
    expect(formatUsd(undefined)).toBe("—")
    expect(formatUsd(NaN)).toBe("—")
  })

  it("位数随量级变化且单调不增", () => {
    expect(formatUsd(0.0003)).toBe("$0.00030")
    expect(formatUsd(0.05)).toBe("$0.0500")
    expect(formatUsd(3.5)).toBe("$3.50")
  })
})

describe("累计用量持久化（跨会话不清零）", () => {
  const store = () => {
    const m = new Map<string, string>()
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
      key: (i: number) => [...m.keys()][i] ?? null,
      length: 0,
    } as unknown as Storage
  }

  it("写出去读回来还是同一个数", () => {
    const st = store()
    saveTokenTotal(st, { input: 120, cacheRead: 5, cacheWrite: 0, output: 40 })
    expect(loadTokenTotal(st)).toEqual({ input: 120, cacheRead: 5, cacheWrite: 0, output: 40 })
  })

  it("坏数据回到 0，不抛", () => {
    const st = store()
    st.setItem(TOKEN_TOTAL_KEY, "{oops")
    expect(loadTokenTotal(st)).toEqual(ZERO_USAGE)
    st.setItem(TOKEN_TOTAL_KEY, JSON.stringify({ input: -5, output: "x" }))
    expect(loadTokenTotal(st)).toEqual(ZERO_USAGE)
  })

  it("没有存储（隐私模式）也能读，返回 0", () => {
    expect(loadTokenTotal(null)).toEqual(ZERO_USAGE)
    expect(() => saveTokenTotal(null, ZERO_USAGE)).not.toThrow()
  })
})
