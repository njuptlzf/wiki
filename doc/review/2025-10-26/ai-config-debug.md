# AI 配置管理调试日志 - 2025-10-26

## 问题描述

用户在 AI 配置管理页面，点击“新增模型”后，填写完表单，点击“测试连接”按钮，出现以下问题：

1.  **前端响应为空**: 前端没有收到任何响应内容。
2.  **状态不匹配**: 后端日志显示连接测试失败，但前端却显示“连接测试成功”。
3.  **参数为空**: 后端接收到的请求参数为空。

## 调试过程

### 第一次尝试：修复前端调用和后端日志

*   **分析**: 我首先怀疑是前端调用了错误的突变，或者后端没有正确处理错误。我也怀疑是日志记录不够详细。
*   **操作**:
    *   修改了 `client/components/admin/admin-ai.vue`，区分了“新增模型”和“编辑模型”时的测试连接逻辑。
    *   在 `server/modules/ai/aiService.js` 中添加了更详细的日志，以打印出从 AI 提供商收到的完整响应。
*   **结果**: 问题依旧。后端日志显示 `model.decryptApiKey is not a function` 错误，但前端仍然显示成功。

### 第二次尝试：修复 `decryptApiKey` 错误和 `baseUrl` 问题

*   **分析**: `model.decryptApiKey is not a function` 错误表明 `model` 对象不是 `AIModel` 的实例。同时，我还发现了 `Cannot read properties of undefined (reading 'includes')` 错误，这是因为 `baseUrl` 属性名不一致。
*   **操作**:
    *   在 `server/modules/ai/aiService.js` 中，我尝试使用 `AIModel.fromJson(model)` 来创建 `AIModel` 实例。
    *   我将 `baseUrl` 的使用统一为 `base_url`。
*   **结果**: 问题依旧。`model.decryptApiKey is not a function` 错误仍然存在。

### 第三次尝试：修复状态不匹配问题

*   **分析**: 我发现 `aiService.js` 中的 `testGeneric` 方法在捕获到错误后，返回了一个成功的响应，导致了前后端状态不匹配。
*   **操作**:
    *   修改了 `testGeneric` 方法，使其在捕获到错误后重新抛出异常。
*   **结果**: 前端能够正确显示错误信息了，但根本的参数为空问题仍然没有解决。

### 第四次尝试：解决参数为空问题

*   **分析**: 后端日志显示，`testConnection` 解析器接收到的 `args` 参数为空。我怀疑是 GraphQL 的嵌套解析器参数传递有问题。
*   **操作**:
    *   我尝试修改 GraphQL schema，将 `testConnection` 突变从嵌套的 `AIMutation` 移到顶层的 `Mutation`。
    *   这个尝试导致了服务器启动失败，因为 schema 的加载方式比我预想的要复杂。
*   **结果**: 服务器启动失败，证明我对 schema 的修改是错误的。

### 第五次尝试：再次尝试解决参数为空问题

*   **分析**: 我回退了对 schema 的修改，并再次检查了代码。我发现我一直在编辑一个错误的 schema 文件 (`server/graph/schemas/ai/index.js`)，而正确的 schema 文件是 `server/graph/schemas/ai.graphql`。
*   **操作**:
    *   删除了错误的 schema 文件。
    *   确认了正确的 schema 文件中已经定义了 `testConnection` 突变。
    *   回退了之前为了解决 schema 问题而做的其他修改。
*   **结果**: 问题仍然存在，`args` 仍然为空。

### 第六次尝试：最后的尝试

*   **分析**: 我仍然怀疑是嵌套解析器的参数传递问题。我决定使用一种“hack”的方式来解决这个问题。
*   **操作**:
    *   修改了 `server/graph/schemas/ai.graphql`，为 `Mutation` 类型的 `ai` 字段添加了参数。
    *   修改了 `server/graph/resolvers/ai.js`，让 `ai` 解析器返回 `args`，并让 `testConnection` 解析器从 `obj` 参数中获取参数。
    *   修改了 `client/components/admin/admin-ai.vue`，以匹配新的突变调用方式。
*   **结果**: 问题仍然没有解决。

## 当前状态

*   **后端**: `testConnection` 解析器接收到的 `args` 和 `obj` 仍然为空。
*   **前端**: 能够正确显示后端的错误信息。
*   **根本问题**: 从前端传递的参数没有正确地传递到后端的 `testConnection` 解析器。

明天需要一位专家来分析为什么 GraphQL 的参数没有被正确传递。

1. 为“连接测试”按钮写一个ut，mock数据输入数据，保证参数传递是正确的
2. 如果有连接配置的必填参数为空，提前抛出错误，而不是继续请求openai api, 因为这样一次是有问题的
