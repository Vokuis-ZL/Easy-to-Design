/// <reference types="vite/client" />

// Vite 客户端类型：让 `import x from "./a.css?raw"`、`import.meta.env` 等有类型。
// 之前这个文件是空的，导致测试里没法读样式表做「样式契约」断言。