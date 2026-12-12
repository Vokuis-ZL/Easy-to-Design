import { describe, it, expect } from "vitest";
import { transform } from "sucrase";
import { compileTsx, missingDeps } from "./compile";

function ok(code: string) {
  const r = compileTsx(code);
  if (r.error !== null) throw new Error("期望编译通过，实际：" + r.error);
  return r.js;
}

describe("compileTsx —— 合法输入", () => {
  it("TS 类型被剥掉、default 交给渲染器", () => {
    const js = ok(
      'interface P { n: number }\nexport default function D({ n }: P) { return <b>{n}</b> }\n',
    );
    expect(js).not.toContain("interface P");
    expect(js).toContain("__ETD_RENDER__");
    expect(js).toContain("exports.default");
  });

  it("完整文件：import React 变成 require('react')，JSX 走 React.createElement", () => {
    const js = ok('import React from "react";\nexport default () => <div className="x">hi</div>;\n');
    expect(js).toContain("require('react')");
    expect(js).toContain("createElement");
  });

  it("只 export default 不 import 的 demo（灵感库的常态）也能编译", () => {
    const js = ok("export default () => <div>bare</div>\n");
    expect(js).toContain("React.createElement");
    expect(js).toContain("exports.default");
  });

  it("没有 default 导出时传 null，不产生 undefined", () => {
    const js = ok('export const A = () => <i/>;\n');
    expect(js).toContain("exports.default == null ? null");
  });
});

describe("compileTsx —— 绝不抛", () => {
  it("语法错误收敛成带行号的 error，而不是 throw", () => {
    const r = compileTsx("const a = <div>\n");
    expect(r.js).toBeNull();
    expect(r.error).toBeTruthy();
    expect(r.error).toMatch(/第 \d+ 行第 \d+ 列/);
  });

  it("第二行出错时报第二行的位置", () => {
    const r = compileTsx("const a = 1;\nconst y = ;\n");
    expect(r.error).toMatch(/第 2 行/);
  });

  it("不传参也不炸", () => {
    expect(compileTsx("").error).not.toBeUndefined();
  });
});

describe("compileTsx —— 缺依赖", () => {
  it("import 了 iframe 满足不了的包就拒绝，并点名是哪个", () => {
    const r = compileTsx('import { motion } from "motion";\nexport default () => <div/>;\n');
    expect(r.js).toBeNull();
    expect(r.error).toContain("motion");
    expect(r.error).toContain("缺少依赖");
  });

  it("@/components/ui/* 这类内部别名同样算缺依赖（不是静默兜底）", () => {
    expect(missingDeps('import { Button } from "@/components/ui/button";')).toEqual([
      "@/components/ui/button",
    ]);
  });

  it("副作用 import 与重导出也算依赖", () => {
    expect(missingDeps('import "@/styles/x.css";')).toEqual(["@/styles/x.css"]);
    expect(missingDeps('export { A } from "@/lib/a";')).toEqual(["@/lib/a"]);
    expect(missingDeps('const p = import("gsap");')).toEqual(["gsap"]);
  });

  it("只依赖 react 时不报缺依赖（re-export 到 react 也放行）", () => {
    expect(missingDeps('import React from "react";\nexport { A } from "react";')).toEqual([]);
  });

  it("重复的缺依赖只列一次", () => {
    expect(missingDeps('import "x";\nimport "x";')).toEqual(["x"]);
  });
});

describe("compileTsx —— 两种 jsx runtime", () => {
  it("classic（默认）：裸 React.createElement，靠注入的全局 React", () => {
    expect(ok("export default () => <div/>;")).toContain("React.createElement");
  });

  it("automatic：自己 require('react/jsx-runtime')，不碰 React 标识符", () => {
    const js = compileTsx("export default () => <div/>;\n", "automatic");
    if (js.error !== null) throw new Error(js.error);
    expect(js.js).toContain("require(\"react/jsx-runtime\")");
    expect(js.js).toContain(".jsx.call(");
  });

  it("automatic + import React 的完整文件也不重复要求全局", () => {
    const r = compileTsx('import React from "react";\nexport default () => <div/>;\n', "automatic");
    expect(r.error).toBeNull();
  });
});

describe("sucrase 契约（防升级回归）", () => {
  it("transform 抛的是带 (行:列) 的 SyntaxError", () => {
    expect(() => transform("const a = <div>", { transforms: ["typescript", "jsx", "imports"] })).toThrow(
      /\(\d+:\d+\)/,
    );
  });
});