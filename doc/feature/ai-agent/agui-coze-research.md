您希望将 AG-UI + Coze/LangGraph + 语义检索的调研内容合并到之前的 Markdown 调研报告中。<cite />我将为您整合完整的调研报告。<cite />

# AG-UI 对接低代码智能体工作流平台完整调研报告

## 一、核心概念介绍

### 1.1 AG-UI 协议

AG-UI 是一个**开放、轻量级、基于事件的协议**，用于标准化 AI 智能体与用户界面应用的连接方式。 [1](#6-0) 它的核心特点包括：

- **事件驱动架构**：通过约 16 种标准事件类型实现智能体与前端的通信 [2](#6-1) 
- **灵活的中间件层**：支持多种事件传输方式（SSE、WebSocket 等） [3](#6-2) 
- **协议栈定位**：与 MCP（工具连接）、A2A（智能体互联）互补，专注于智能体与用户的交互 [4](#6-3) 

### 1.2 低代码智能体工作流平台

#### Coze 平台
Coze 是一个**拖拽式智能体工作流平台**，允许用户通过可视化界面构建智能体工作流。<cite />目前 AG-UI **不原生支持 Coze**，需要通过中间层适配器实现集成。<cite />

#### LangGraph 框架
LangGraph 是一个**工作流编排框架**，用于构建有状态的多智能体应用程序。 [5](#6-4) 它提供：
- **状态管理**：通过 `StateGraph` 和 `MessagesState` 管理对话状态<cite />
- **工作流编排**：定义节点和边来构建复杂的智能体逻辑<cite />
- **原生 AG-UI 支持**：有官方集成包，无需编写中间件 [6](#6-5) 

### 1.3 集成模式对比

AG-UI 提供两种集成模式：

| 模式 | 适用场景 | 实现方式 | 优势 |
|------|---------|---------|------|
| **Middleware 模式** | 包装现有框架/协议 | 扩展 `AbstractAgent` 类 | 进程内运行，适合框架集成 |
| **Server 模式** | 独立服务或新建智能体 | 创建 HTTP 端点 | 独立部署，跨服务集成 | [7](#6-6) 

## 二、Coze 集成方案设计

### 2.1 推荐方案：Middleware 模式

对于 Coze 集成，推荐使用 **Middleware 模式**，原因如下：

1. Coze 作为现有平台，需要将其 API 响应转换为 AG-UI 事件
2. 可以在应用进程内运行，减少网络开销
3. 便于与前端框架（如 CopilotKit）集成 [8](#6-7) 

### 2.2 核心实现流程

```mermaid
graph LR
    A["前端发送 RunAgentInput"] --> B["CozeAgent.run()"]
    B --> C["发送 RUN_STARTED"]
    C --> D["调用 Coze API"]
    D --> E["流式接收响应"]
    E --> F["转换为 AG-UI 事件"]
    F --> G["TEXT_MESSAGE_CHUNK"]
    F --> H["TOOL_CALL_CHUNK"]
    G --> I["发送 RUN_FINISHED"]
    H --> I
```

## 三、完整实现 Demo

### 3.1 项目初始化

```bash
# 克隆 AG-UI 仓库
git clone git@github.com:ag-ui-protocol/ag-ui.git
cd ag-ui/

# 复制 middleware 模板
cp -r integrations/middleware-starter integrations/coze
``` [9](#6-8) 

### 3.2 核心代码实现

**文件：`integrations/coze/src/index.ts`**

```typescript
import {
  AbstractAgent,
  RunAgentInput,
  EventType,
  BaseEvent,
} from "@ag-ui/client"
import { Observable } from "rxjs"

// Coze API 配置接口
interface CozeConfig {
  apiKey: string      // Coze API 密钥
  botId: string       // Bot ID
  baseUrl?: string    // API 基础 URL
}

// Coze 消息类型定义
interface CozeMessage {
  role: "user" | "assistant"
  content: string
  type: "answer" | "function_call" | "tool_output"
}

// Coze 流式响应块
interface CozeStreamChunk {
  event: "message" | "done" | "error"
  message?: CozeMessage
  conversation_id?: string
}

export class CozeAgent extends AbstractAgent {
  private config: CozeConfig

  constructor(config: CozeConfig) {
    super()
    this.config = {
      baseUrl: "https://api.coze.com/v1",
      ...config,
    }
  }

  run(input: RunAgentInput): Observable<BaseEvent> {
    return new Observable<BaseEvent>((observer) => {
      const messageId = Date.now().toString()
      
      // 步骤 1: 发送运行开始事件
      observer.next({
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
      } as any)

      // 步骤 2: 调用 Coze API 并处理流式响应
      this.streamCozeResponse(input, messageId, observer)
        .then(() => {
          // 步骤 5: 发送运行完成事件
          observer.next({
            type: EventType.RUN_FINISHED,
            threadId: input.threadId,
            runId: input.runId,
          } as any)
          observer.complete()
        })
        .catch((error) => {
          // 错误处理
          observer.next({
            type: EventType.RUN_ERROR,
            message: error.message,
          } as any)
          observer.error(error)
        })
    })
  }

  private async streamCozeResponse(
    input: RunAgentInput,
    messageId: string,
    observer: any
  ): Promise<void> {
    // 构建 Coze API 请求
    const response = await fetch(
      `${this.config.baseUrl}/chat/stream`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bot_id: this.config.botId,
          user_id: input.threadId,
          query: input.messages[input.messages.length - 1].content,
          stream: true,
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`Coze API error: ${response.statusText}`)
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) {
      throw new Error("No response body")
    }

    let buffer = ""
    let isFirstChunk = true

    // 步骤 3: 流式读取并解析响应
    while (true) {
      const { done, value } = await reader.read()
      
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split("\n")
      buffer = lines.pop() || ""

      for (const line of lines) {
        if (!line.trim() || !line.startsWith("data:")) continue

        try {
          const data: CozeStreamChunk = JSON.parse(
            line.slice(5).trim()
          )

          // 步骤 4: 转换 Coze 事件为 AG-UI 事件
          if (data.event === "message" && data.message) {
            if (isFirstChunk) {
              observer.next({
                type: EventType.TEXT_MESSAGE_START,
                messageId,
                role: "assistant",
              } as any)
              isFirstChunk = false
            }

            // 处理文本消息
            if (data.message.type === "answer") {
              observer.next({
                type: EventType.TEXT_MESSAGE_CHUNK,
                messageId,
                role: "assistant",
                delta: data.message.content,
              } as any)
            } 
            // 处理工具调用
            else if (data.message.type === "function_call") {
              const toolCallId = `tool_${Date.now()}`
              observer.next({
                type: EventType.TOOL_CALL_CHUNK,
                toolCallId,
                toolCallName: "coze_function",
                delta: data.message.content,
              } as any)
            }
          } else if (data.event === "done") {
            observer.next({
              type: EventType.TEXT_MESSAGE_END,
              messageId,
            } as any)
          }
        } catch (e) {
          console.error("Failed to parse Coze response:", e)
        }
      }
    }
  }
}
```

### 3.3 注册到测试环境

**文件：`apps/dojo/src/menu.ts`**

```typescript
export const menuIntegrations: MenuIntegrationConfig[] = [
  // ... 其他集成
  {
    id: "coze",
    name: "Coze",
    features: ["agentic_chat"],
  },
]
``` [10](#6-9) 

**文件：`apps/dojo/src/agents.ts`**

```typescript
import { CozeAgent } from "@ag-ui/coze"

export const agentsIntegrations: AgentIntegrationConfig[] = [
  // ... 其他集成
  {
    id: "coze",
    agents: async () => {
      return {
        agentic_chat: new CozeAgent({
          apiKey: process.env.COZE_API_KEY!,
          botId: process.env.COZE_BOT_ID!,
        }),
      }
    },
  },
]
```

### 3.4 启动测试

```bash
# 设置环境变量
export COZE_API_KEY=your-coze-api-key
export COZE_BOT_ID=your-bot-id

# 安装依赖
pnpm install

# 启动开发服务器
turbo run dev
``` 
[11](#6-10) 

访问 `http://localhost:3000`，从下拉菜单选择 "Coze" 即可测试。<cite />

## 四、关键技术要点

### 4.1 AG-UI 事件生命周期

所有 AG-UI 智能体交互必须遵循以下事件序列：


RUN_STARTED → 内容事件 → RUN_FINISHED/RUN_ERROR [12](#6-11) 

### 4.2 事件类型映射

| Coze 事件 | AG-UI 事件 | 说明 |
|-----------|-----------|------|
| `workflow_started` | `RUN_STARTED` | 工作流开始 |
| `message` (type: answer) | `TEXT_MESSAGE_CHUNK` | 文本消息块 |
| `message` (type: function_call) | `TOOL_CALL_CHUNK` | 工具调用 |
| `done` | `RUN_FINISHED` | 执行完成 |
| `error` | `RUN_ERROR` | 执行错误 |

## 五、语义检索集成方案

### 5.1 核心问题分析

在 Markdown 管理系统中集成 AG-UI 智能体对话框，实现文档增删改查功能时，**是否需要语义检索取决于具体需求场景**。<cite />

### 5.2 两种实现方案对比

#### 方案一：直接操作模式（无需向量数据库）

如果文档数量较少（< 20 个），可以采用 AG-UI 的 **Predictive State Updates** 模式。 [13](#6-12) 

**特点**：
1. **直接传递文档内容**：将当前文档内容作为智能体的状态（`AgentState`）<cite />
2. **实时编辑**：智能体直接修改文档内容，前端实时显示差异<cite />
3. **工具调用**：通过 `write_document` 工具实现文档修改<cite />

**适用场景**：
- 单文档编辑器
- 小型文档集合（< 10 个文档）
- 用户明确指定要操作的文档

#### 方案二：语义检索模式（需要向量数据库）

如果系统有以下需求，则**需要引入向量数据库和 Embedding 模型**：

1. **大量文档**：管理数百或数千个 Markdown 文档
2. **模糊查询**：用户说"找到关于 API 集成的文档"而不是指定文件名
3. **智能推荐**：根据上下文自动找到相

Wiki pages you might want to explore:
- [Getting Started (ag-ui-protocol/ag-ui)](/wiki/ag-ui-protocol/ag-ui#3)

您的问题涉及到对 **LangGraph** 和 **Coze** 在与 AG-UI 集成时的能力差异的理解。<cite />让我澄清几个关键概念：

## 核心误解澄清

### LangGraph 本身不提供向量数据库/向量模型

**LangGraph 是一个工作流编排框架**，用于构建有状态的多智能体应用程序。 [1](#5-0) 它本身**不包含向量数据库或向量模型**，这些是需要您自己集成的外部组件。<cite />

LangGraph 提供的是：
- **状态管理**：通过 `StateGraph` 和 `MessagesState` 管理对话状态 [2](#5-1) 
- **工作流编排**：定义节点和边来构建复杂的智能体逻辑 [3](#5-2) 
- **子图支持**：模块化的智能体架构 [4](#5-3) 

### 向量检索需要您自己实现

无论使用 **AG-UI + LangGraph** 还是 **AG-UI + Coze**，如果需要语义检索功能，您都需要：

1. **选择向量数据库**（Pinecone、Weaviate、Qdrant 等）
2. **选择 Embedding 模型**（OpenAI Embeddings、HuggingFace 等）
3. **在工作流中集成检索逻辑**

## AG-UI + Coze vs AG-UI + LangGraph 能力对比

| 能力维度 | AG-UI + LangGraph | AG-UI + Coze | 说明 |
|---------|------------------|--------------|------|
| **工作流编排** | ✅ 代码定义 | ✅ 可视化拖拽 | Coze 更易用，LangGraph 更灵活 |
| **状态管理** | ✅ 原生支持 | ✅ 支持 | 两者都支持 |
| **工具调用** | ✅ 原生支持 | ✅ 支持 | 两者都支持 |
| **向量检索** | ❌ 需自行集成 | ❌ 需自行集成 | **两者都不内置** |
| **AG-UI 集成** | ✅ 原生支持 | ❌ 需中间件 | LangGraph 有官方集成 [5](#5-4)  |

## 实际实现示例

### LangGraph 中使用向量检索

在 LangGraph 工作流中，您需要自己定义检索工具：

```python
from langchain_core.tools import tool
from langchain_openai import OpenAIEmbeddings
from pinecone import Pinecone

@tool
def search_documents(query: str) -> str:
    """根据语义搜索相关文档"""
    # 1. 获取查询的向量表示
    embeddings = OpenAIEmbeddings()
    query_vector = embeddings.embed_query(query)
    
    # 2. 在向量数据库中搜索
    pc = Pinecone(api_key="your-key")
    index = pc.Index("documents")
    results = index.query(vector=query_vector, top_k=5)
    
    # 3. 返回结果
    return results
```

然后在 LangGraph 节点中使用这个工具。<cite />

### Coze 中使用向量检索

Coze 作为低代码平台，您需要：
1. 在 Coze 工作流中配置外部 API 调用节点
2. 调用您自己部署的向量检索服务
3. 通过 AG-UI 中间件将结果传递给前端

**关键点**：Coze 本身也不提供向量数据库，您需要自己搭建检索服务。<cite />

## 为什么之前建议使用 LangGraph？

在之前的回答中提到 LangGraph，是因为：

1. **AG-UI 原生支持**：LangGraph 有官方的 AG-UI 集成包 [6](#5-5) ，无需编写中间件
2. **示例丰富**：AG-UI Dojo 中有大量 LangGraph 示例 [7](#5-6) 
3. **灵活性高**：可以用 Python 代码精确控制向量检索逻辑

但这**不意味着 LangGraph 内置了向量检索能力**。<cite />

## 总结

**AG-UI + Coze** 和 **AG-UI + LangGraph** 在核心能力上是相似的：

- ✅ 都支持工作流编排
- ✅ 都支持状态管理和工具调用
- ❌ **都不内置向量数据库/向量模型**
- 🔧 都需要您自己集成语义检索功能

**主要区别**：
- **Coze**：拖拽式界面，易用但需要中间件对接 AG-UI
- **LangGraph**：代码定义，灵活且有 AG-UI 原生支持 [8](#5-7) 

如果您需要语义检索，无论选择哪个平台，都需要额外集成向量数据库（如 Pinecone）和 Embedding 模型（如 OpenAI Embeddings）。<cite />

Wiki pages you might want to explore:
- [Overview (ag-ui-protocol/ag-ui)](/wiki/ag-ui-protocol/ag-ui#1)

### Citations

**File:** integrations/langgraph/python/README.md (L1-11)
```markdown
# ag-ui-langgraph

Implementation of the AG-UI protocol for LangGraph.

Provides a complete Python integration for LangGraph agents with the AG-UI protocol, including FastAPI endpoint creation and comprehensive event streaming.

## Installation

```bash
pip install ag-ui-langgraph
```
```

**File:** integrations/langgraph/python/ag_ui_langgraph/agent.py (L6-16)
```python
from langgraph.graph.state import CompiledStateGraph

try:
    from langchain.schema import BaseMessage, SystemMessage
except ImportError:
    # Langchain >= 1.0.0
    from langchain_core.messages import BaseMessage, SystemMessage
    
from langchain_core.runnables import RunnableConfig, ensure_config
from langchain_core.messages import HumanMessage
from langgraph.types import Command
```

**File:** apps/dojo/src/app/[integrationId]/feature/subgraphs/README.mdx (L7-16)
```text
**Subgraphs** are the key to building modular, scalable AI systems in LangGraph. A subgraph is essentially "a graph that is used as a node in another graph" - enabling powerful encapsulation and reusability.
For more info, check out the [LangGraph docs](https://langchain-ai.github.io/langgraph/concepts/subgraphs/).

### Key Concepts

- **Encapsulation**: Each subgraph handles a specific domain with its own expertise
- **Modularity**: Subgraphs can be developed, tested, and maintained independently  
- **Reusability**: The same subgraph can be used across multiple parent graphs
- **State Communication**: Subgraphs can share state or use different schemas with transformations

```

**File:** apps/dojo/src/app/[integrationId]/feature/subgraphs/README.mdx (L19-43)
```text
This travel planner demonstrates **supervisor-coordinated subgraphs** with **human-in-the-loop** decision making:

### Parent Graph: Travel Supervisor
- **Role**: Coordinates the travel planning process and routes to specialized agents
- **State Management**: Maintains a shared itinerary object across all subgraphs
- **Intelligence**: Determines what's needed and when each agent should be called

### Subgraph 1: ✈️ Flights Agent
- **Specialization**: Finding and booking flight options
- **Process**: Presents flight options from Amsterdam to San Francisco with recommendations
- **Interaction**: Uses interrupts to let users choose their preferred flight
- **Data**: Static flight options (KLM, United) with pricing and duration

### Subgraph 2: 🏨 Hotels Agent  
- **Specialization**: Finding and booking accommodation
- **Process**: Shows hotel options in San Francisco with different price points
- **Interaction**: Uses interrupts for user to select their preferred hotel
- **Data**: Static hotel options (Hotel Zephyr, Ritz-Carlton, Hotel Zoe)

### Subgraph 3: 🎯 Experiences Agent
- **Specialization**: Curating restaurants and activities
- **Process**: AI-powered recommendations based on selected flights and hotels
- **Features**: Combines 2 restaurants and 2 activities with location-aware suggestions
- **Data**: Static experiences (Pier 39, Golden Gate Bridge, Swan Oyster Depot, Tartine Bakery)

```

**File:** README.md (L93-93)
```markdown
| [LangGraph](https://www.langchain.com/langgraph) | ✅ Supported | ➡️ [Docs](https://docs.copilotkit.ai/langgraph/) 🎮 [Demos](https://dojo.ag-ui.com/langgraph-fastapi/feature/shared_state) |
```

**File:** apps/dojo/src/menu.ts (L5-16)
```typescript
    id: "langgraph",
    name: "LangGraph (Python)",
    features: [
      "agentic_chat",
      "backend_tool_rendering",
      "human_in_the_loop",
      "agentic_generative_ui",
      "predictive_state_updates",
      "shared_state",
      "tool_based_generative_ui",
      "subgraphs",
    ],
```

**File:** integrations/langgraph/python/ag_ui_langgraph/__init__.py (L1-17)
```python
from .agent import LangGraphAgent
from .types import (
    LangGraphEventTypes,
    CustomEventNames,
    State,
    SchemaKeys,
    MessageInProgress,
    RunMetadata,
    MessagesInProgressRecord,
    ToolCall,
    BaseLangGraphPlatformMessage,
    LangGraphPlatformResultMessage,
    LangGraphPlatformActionExecutionMessage,
    LangGraphPlatformMessage,
    PredictStateTool
)
from .endpoint import add_langgraph_fastapi_endpoint
```

### Citations

**File:** docs/introduction.mdx (L8-8)
```text

```

**File:** README.md (L40-40)
```markdown

```

**File:** README.md (L43-46)
```markdown

**AG-UI includes a flexible middleware layer** that ensures compatibility across diverse environments:

- Works with **any event transport** (SSE, WebSockets, webhooks, etc.)
```

**File:** README.md (L61-63)
```markdown
AG-UI is complementary to the other 2 top agentic protocols
- MCP gives agents tools
- A2A allows agents to communicate with other agents
```

**File:** README.md (L92-92)
```markdown
| ---------- | ------- | ---------------- |
```

**File:** integrations/langgraph/python/README.md (L1-4)
```markdown
# ag-ui-langgraph

Implementation of the AG-UI protocol for LangGraph.

```

**File:** docs/quickstart/middleware.mdx (L9-12)
```text

A middleware implementation allows you to **translate existing protocols and
applications to AG-UI events**. This approach creates a bridge between your
existing system and AG-UI, making it perfect for adding agent capabilities to
```

**File:** docs/quickstart/middleware.mdx (L14-24)
```text

## When to use a middleware implementation

Middleware is the flexible option. It allows you to translate existing protocols
and applications to AG-UI events creating a bridge between your existing system
and AG-UI.

Middleware is great for:

- Taking your **existing protocol or API** and **translating it universally**
- Working within the confines of **an existing system or framework**
```

**File:** docs/quickstart/middleware.mdx (L74-84)
```text

Start by cloning the repo

```bash
git clone git@github.com:ag-ui-protocol/ag-ui.git
cd ag-ui/
```

Copy the middleware-starter template to create your OpenAI integration:

```bash
```

**File:** docs/quickstart/middleware.mdx (L109-122)
```text

Finally, introduce your integration to the dojo by adding it to
`apps/dojo/src/menu.ts`:

```ts
// ...
export const menuIntegrations: MenuIntegrationConfig[] = [
  // ...

  {
    id: "openai",
    name: "OpenAI",
    features: ["agentic_chat"],
  },
```

**File:** docs/quickstart/middleware.mdx (L175-185)
```text
## Step 3 – Start the dojo

Now let's see your work in action:

```bash
# Install dependencies
pnpm install

# Compile the project and run the dojo
turbo run dev
```
```

**File:** docs/quickstart/middleware.mdx (L390-391)
```text
   `TOOL_CALL_CHUNK`
4. **Finish** – We emit `RUN_FINISHED` (or `RUN_ERROR` if something goes wrong)
```

**File:** apps/dojo/src/files.json (L650-680)
```json
  "langgraph::predictive_state_updates": [
    {
      "name": "page.tsx",
      "content": "\"use client\";\nimport \"@copilotkit/react-ui/styles.css\";\nimport \"./style.css\";\n\nimport MarkdownIt from \"markdown-it\";\nimport React from \"react\";\n\nimport { diffWords } from \"diff\";\nimport { useEditor, EditorContent } from \"@tiptap/react\";\nimport StarterKit from \"@tiptap/starter-kit\";\nimport { useEffect, useState } from \"react\";\nimport { CopilotKit, useCoAgent, useCopilotAction, useCopilotChat } from \"@copilotkit/react-core\";\nimport { CopilotChat, CopilotSidebar } from \"@copilotkit/react-ui\";\nimport { useMobileView } from \"@/utils/use-mobile-view\";\nimport { useMobileChat } from \"@/utils/use-mobile-chat\";\nimport { useURLParams } from \"@/contexts/url-params-context\";\n\nconst extensions = [StarterKit];\n\ninterface PredictiveStateUpda ... (truncated)
      "language": "typescript",
      "type": "file"
    },
    {
      "name": "style.css",
      "content": "/* Basic editor styles */\n.tiptap-container {\n  height: 100vh; /* Full viewport height */\n  width: 100vw; /* Full viewport width */\n  display: flex;\n  flex-direction: column;\n}\n\n.tiptap {\n  flex: 1; /* Take up remaining space */\n  overflow: auto; /* Allow scrolling if content overflows */\n}\n\n.tiptap :first-child {\n  margin-top: 0;\n}\n\n/* List styles */\n.tiptap ul,\n.tiptap ol {\n  padding: 0 1rem;\n  margin: 1.25rem 1rem 1.25rem 0.4rem;\n}\n\n.tiptap ul li p,\n.tiptap ol li p {\n  margin-top: 0.25em;\n  margin-bottom: 0.25em;\n}\n\n/* Heading styles */\n.tiptap h1,\n.tiptap h2,\n.tiptap h3,\n.tiptap h4,\n.tiptap h5,\n.tiptap h6 {\n  line-height: 1.1;\n  margin-top: 2.5rem;\n  text-wrap: pretty;\n  font-weight: bold;\n}\n\n.tiptap h1,\n.tiptap h2,\n.tiptap ... (truncated)
      "language": "css",
      "type": "file"
    },
    {
      "name": "README.mdx",
      "content": "# 📝 Predictive State Updates Document Editor\n\n## What This Demo Shows\n\nThis demo showcases CopilotKit's **predictive state updates** for real-time\ndocument collaboration:\n\n1. **Live Document Editing**: Watch as your Copilot makes changes to a document\n   in real-time\n2. **Diff Visualization**: See exactly what's being changed as it happens\n3. **Streaming Updates**: Changes are displayed character-by-character as the\n   Copilot works\n\n## How to Interact\n\nTry these interactions with the collaborative document editor:\n\n- \"Fix the grammar and typos in this document\"\n- \"Make this text more professional\"\n- \"Add a section about [topic]\"\n- \"Summarize this content in bullet points\"\n- \"Change the tone to be more casual\"\n\nWatch as the Copilot process ... (truncated)
      "language": "markdown",
      "type": "file"
    },
    {
      "name": "agent.py",
      "content": "\"\"\"\nA demo of predictive state updates using LangGraph.\n\"\"\"\n\nimport uuid\nfrom typing import List, Any, Optional\nimport os\n\n# LangGraph imports\nfrom langchain_core.runnables import RunnableConfig\nfrom langchain_core.messages import SystemMessage\nfrom langchain_core.tools import tool\nfrom langgraph.graph import StateGraph, END, START\nfrom langgraph.types import Command\nfrom langgraph.graph import MessagesState\nfrom langgraph.checkpoint.memory import MemorySaver\nfrom langchain_openai import ChatOpenAI\n\n@tool\ndef write_document_local(document: str): # pylint: disable=unused-argument\n    \"\"\"\n    Write a document. Use markdown formatting to format the document.\n    It's good to format the document extensively so it's easy to read.\n    You can use ... (truncated)
      "language": "python",
      "type": "file"
    },
    {
      "name": "agent.ts",
      "content": "/**\n * A demo of predictive state updates using LangGraph.\n */\n\nimport { v4 as uuidv4 } from \"uuid\";\nimport { ChatOpenAI } from \"@langchain/openai\";\nimport { SystemMessage } from \"@langchain/core/messages\";\nimport { RunnableConfig } from \"@langchain/core/runnables\";\nimport { Command, Annotation, MessagesAnnotation, StateGraph, END, START } from \"@langchain/langgraph\";\n\nconst WRITE_DOCUMENT_TOOL = {\n  type: \"function\",\n  function: {\n    name: \"write_document_local\",\n    description: [\n      \"Write a document. Use markdown formatting to format the document.\",\n      \"It's good to format the document extensively so it's easy to read.\",\n      \"You can use all kinds of markdown.\",\n      \"However, do not use italic or strike-through formatt ... (truncated)
      "language": "ts",
      "type": "file"
    }
```
