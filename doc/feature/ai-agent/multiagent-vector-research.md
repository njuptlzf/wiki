# **多工作流协作**和**工作流结合向量数据库进行语义检索**
该文档介绍:
- Coze Studio 中**多工作流协作**和**工作流结合向量数据库进行语义检索**这两个功能的具体场景和区别
- 多工作流协作和工作流结合向量数据库进行语义检索的区别

## 多工作流协作

多工作流协作是指多个用户可以同时在同一个工作流上进行编辑和协作。 [1](#0-0) 

**具体场景示例:**
- 团队成员可以同时编辑同一个工作流,实时看到彼此的修改<cite />
- 工作流定义中包含 `collaborator_mode` 字段来控制协作模式的开启/关闭 [2](#0-1) 
- 系统提供了 `ListCollaborators` API 来查询协作者列表 [3](#0-2) 

**技术实现:**
协作模式通过 `CollaboratorMode` 枚举控制,有 `Close` (关闭)和 `Open` (开启)两种状态。 [1](#0-0) 

## 工作流结合向量数据库进行语义检索

工作流可以通过知识库节点(`Dataset` 节点)结合向量数据库进行语义检索。 [4](#0-3) 

**具体场景示例:**
- 在工作流中添加知识库节点,根据输入查询召回最匹配的信息 [5](#0-4) 
- 支持配置 `topK`(返回结果数量)、`minScore`(最小相似度分数)等参数 [6](#0-5) 
- 可以选择多个知识库进行检索 [7](#0-6) 

**技术实现:**
系统支持多种向量数据库实现,包括 OceanBase、Milvus 和 VikingDB:<cite />
- OceanBase 实现了向量存储和检索功能,使用余弦距离进行相似度计算 [8](#0-7) 
- 检索过程包括:将查询文本转换为向量嵌入,然后在向量数据库中搜索最相似的文档 [9](#0-8) 
- 支持向量索引和关键词索引两种索引方式 [10](#0-9) 

## 主要区别

1. **功能定位不同:**
   - 多工作流协作:关注多人实时编辑同一工作流的协同能力<cite />
   - 向量数据库语义检索:关注在工作流执行时从知识库中智能检索相关信息的能力<cite />

2. **使用阶段不同:**
   - 多工作流协作:发生在工作流设计和编辑阶段<cite />
   - 向量数据库语义检索:发生在工作流运行时,作为工作流中的一个节点执行<cite />

3. **技术实现不同:**
   - 多工作流协作:需要实时同步机制和协作者管理<cite />
   - 向量数据库语义检索:需要向量嵌入模型、向量数据库和相似度计算<cite />

## Notes

Coze Studio 支持多种检索策略,包括语义检索(`SearchTypeSemantic`)、全文检索(`SearchTypeFullText`)和混合检索(`SearchTypeHybrid`)。 [11](#0-10)  系统还支持重排序(rerank)功能来优化检索结果。 [12](#0-11)

### Citations

**File:** idl/workflow/workflow.thrift (L31-33)
```text
    Close = 0, // Turn off multiplayer collaboration mode
    Open  = 1, // Enable multiplayer collaboration mode
}
```

**File:** idl/workflow/workflow.thrift (L60-60)
```text
    25:          CollaboratorMode   collaborator_mode          , // Workflow Multiplayer Collaboration Button Status
```

**File:** frontend/packages/arch/idl/src/auto-generated/workflow_api/index.ts (L450-468)
```typescript
  /**
   * POST /api/workflow_api/list_collaborators
   *
   * 查询协作者列表
   */
  ListCollaborators(
    req: workflow.ListCollaboratorsRequest,
    options?: T,
  ): Promise<workflow.ListCollaboratorsResponse> {
    const _req = req;
    const url = this.genBaseURL('/api/workflow_api/list_collaborators');
    const method = 'POST';
    const data = {
      workflow_id: _req['workflow_id'],
      space_id: _req['space_id'],
      Base: _req['Base'],
    };
    return this.request({ url, method, data }, options);
  }
```

**File:** frontend/packages/arch/idl/src/auto-generated/workflow_api/namespaces/workflow.ts (L425-425)
```typescript
  Dataset = 6,
```

**File:** frontend/packages/workflow/base/src/utils/schema-extractor/__tests__/resource/workflow-schema.ts (L322-326)
```typescript
          title: '知识库',
          icon: 'icon-Knowledge.png',
          description:
            '在选定的知识中,根据输入变量召回最匹配的信息,并以列表形式返回',
          subTitle: '知识库',
```

**File:** frontend/packages/workflow/base/src/utils/schema-extractor/__tests__/resource/workflow-schema.ts (L355-366)
```typescript
          datasetParam: [
            {
              name: 'datasetList',
              input: {
                type: 'list',
                schema: { type: 'string' },
                value: {
                  type: 'literal',
                  content: ['7330215302133268524', '7330215302133268524'],
                },
              },
            },
```

**File:** frontend/packages/workflow/base/src/utils/schema-extractor/__tests__/resource/workflow-schema.ts (L368-387)
```typescript
              name: 'topK',
              input: {
                type: 'integer',
                value: { type: 'literal', content: 6 },
              },
            },
            {
              name: 'minScore',
              input: {
                type: 'number',
                value: { type: 'literal', content: 0.5 },
              },
            },
            {
              name: 'strategy',
              input: {
                type: 'integer',
                value: { type: 'literal', content: 1 },
              },
            },
```

**File:** backend/infra/document/searchstore/impl/oceanbase/oceanbase_searchstore.go (L99-168)
```go
func (s *oceanbaseSearchStore) Retrieve(ctx context.Context, query string, opts ...retriever.Option) ([]*schema.Document, error) {
	startTime := time.Now()
	defer func() {
		logs.CtxInfof(ctx, "Retrieve operation completed in %v", time.Since(startTime))
	}()

	options := retriever.GetCommonOptions(&retriever.Options{TopK: ptr.Of(10)}, opts...)

	embeddings, err := s.manager.config.Embedding.EmbedStrings(ctx, []string{query})
	if err != nil {
		return nil, fmt.Errorf("[Retrieve] failed to embed query: %w", err)
	}

	if len(embeddings) == 0 {
		return nil, fmt.Errorf("[Retrieve] failed to generate embedding for query")
	}

	results, err := s.manager.config.Client.SearchVectors(
		ctx,
		s.collectionName,
		embeddings[0],
		ptr.From(options.TopK),
		0.1,
	)
	if err != nil {
		return nil, fmt.Errorf("[Retrieve] failed to search vectors: %w", err)
	}

	logs.CtxInfof(ctx, "OceanBase returned %d results", len(results))

	documents := make([]*schema.Document, 0, len(results))
	for _, result := range results {
		metadata, err := JSONToMetadata(result.Metadata)
		if err != nil {
			logs.CtxWarnf(ctx, "Failed to parse metadata for result %s: %v", result.VectorID, err)
			metadata = make(map[string]interface{})
		}

		doc := &schema.Document{
			ID:       result.VectorID,
			Content:  result.Content,
			MetaData: metadata,
		}

		similarityScore := result.SimilarityScore
		logs.CtxInfof(ctx, "Setting score for document %s: %f", result.VectorID, similarityScore)
		doc.WithScore(similarityScore)

		documents = append(documents, doc)
	}

	sort.Slice(documents, func(i, j int) bool {
		return documents[i].Score() > documents[j].Score()
	})

	if len(documents) > 0 {
		s.normalizeScores(documents)
	}

	if len(documents) > ptr.From(options.TopK) {
		documents = documents[:ptr.From(options.TopK)]
	}

	logs.CtxInfof(ctx, "Retrieved %d documents from OceanBase collection: %s", len(documents), s.collectionName)
	for i, doc := range documents {
		logs.CtxInfof(ctx, "Document %d: ID=%s, Score=%.6f, Content=%s",
			i+1, doc.ID, doc.Score(), doc.Content[:min(len(doc.Content), 50)])
	}

	return documents, nil
```

**File:** frontend/packages/workflow/playground/src/form-extensions/setters/dataset-write-index/index.tsx (L66-114)
```typescript
      <CheckboxWithLabel
        label={I18n.t('kl_write_017')}
        description={I18n.t('kl_write_018')}
        checked={value?.vectorIndexing}
        onChange={v =>
          onChange?.({
            ...value,
            vectorIndexing: v as boolean,
          })
        }
        readonly={readonly}
        disabled
      >
        <CheckboxWithLabel
          needCheckBox={false}
          label={I18n.t('kl_write_019')}
          style={{ paddingLeft: '22px' }}
        >
          <Select
            size="small"
            className={styles['model-select']}
            optionList={vectorModelOptions}
            style={{ width: '426px', height: '24px', borderColor: '#06070926' }}
            value={value?.vectorModel?.name}
            onChange={v =>
              onChange({
                ...value,
                vectorModel: {
                  name: v as string,
                },
              })
            }
            // The first phase only supports the default model.
            disabled={readonly || true}
          />
        </CheckboxWithLabel>
      </CheckboxWithLabel>
      <CheckboxWithLabel
        label={I18n.t('kl_write_020')}
        description={I18n.t('kl_write_021')}
        checked={value?.keywordIndexing}
        onChange={v =>
          onChange?.({
            ...value,
            keywordIndexing: v as boolean,
          })
        }
        disabled
      />
```

**File:** backend/domain/knowledge/service/retrieve.go (L532-542)
```go
	switch retrieveCtx.Strategy.SearchType {
	case knowledgeModel.SearchTypeSemantic:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(vectorRetrieveResult))
	case knowledgeModel.SearchTypeFullText:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(esRetrieveResult))
	case knowledgeModel.SearchTypeHybrid:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(vectorRetrieveResult))
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(esRetrieveResult))
	default:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(vectorRetrieveResult))
	}
```

**File:** backend/domain/knowledge/service/retrieve.go (L549-557)
```go
	resp, err := k.reranker.Rerank(ctx, &rerank.Request{
		Query: query,
		Data:  retrieveResultArr,
		TopN:  retrieveCtx.Strategy.TopK,
	})
	if err != nil {
		logs.CtxErrorf(ctx, "rerank failed: %v", err)
		return nil, err
	}
```

# 举一个工作流串联执行的实际例子

## 场景示例:客户服务工单处理系统

假设您要构建一个智能客服系统,用户提交问题后,系统需要自动分类、分配工单并发送通知。<cite />

### 工作流设计

**工作流1 - 问题分类工作流**
- 输入:用户问题描述
- 使用 LLM 节点分析问题类型(技术问题/账单问题/产品咨询等)
- 输出:问题分类结果和优先级

**工作流2 - 工单分配工作流**
- 输入:问题分类和优先级
- 使用数据库节点查询可用的客服人员
- 根据专长和工作负载分配工单
- 输出:分配的客服人员ID

**工作流3 - 通知发送工作流**
- 输入:工单信息和客服人员ID
- 调用插件节点发送邮件/消息通知
- 记录通知状态到数据库

### 技术实现

在 Coze Studio 中,您可以通过**子工作流节点**实现这个串联: [1](#2-0) 

主工作流的结构:
1. 开始节点接收用户输入
2. 子工作流节点调用"问题分类工作流" [2](#2-1) 
3. 子工作流节点调用"工单分配工作流"
4. 子工作流节点调用"通知发送工作流"
5. 结束节点返回处理结果

### 数据流转

系统会自动处理工作流之间的数据传递: [3](#2-2) 

- 工作流1的输出(`分类结果`)自动成为工作流2的输入
- 工作流2的输出(`客服人员ID`)传递给工作流3
- 每个子工作流都是独立可复用的模块

### 与智能体集成

您也可以在智能体的 LLM 节点中配置这些工作流,让 AI 根据对话内容自动决定是否触发工单处理流程: [4](#2-3) 

用户:"我的账单有问题"
→ 智能体识别意图
→ 自动调用工单处理主工作流
→ 依次执行分类、分配、通知三个子工作流
→ 返回:"已为您创建工单,客服人员将在30分钟内联系您"

## 与前面例子的对比

**审计日志查询场景**:
- 侧重数据查询和聚合
- 工作流之间是顺序依赖关系(必须先查企业,再查日志)

**工单处理场景**:
- 侧重业务流程编排
- 工作流之间是流水线关系(分类→分配→通知)
- 每个环节都可以独立测试和复用

## Notes

Coze Studio 支持工作流的依赖管理和引用追踪。 [5](#2-4) 当您修改被引用的子工作流时,系统会提示哪些主工作流会受到影响。 [6](#2-5) 这确保了工作流串联的稳定性和可维护性。<cite />

### Citations

**File:** frontend/packages/arch/idl/src/auto-generated/debugger_api/namespaces/infra.ts (L39-40)
```typescript
  /** Coze SubWorkflow，即在Workflow中被引用的子Workflow */
  CozeSubWorkflow = 10003,
```

**File:** backend/domain/workflow/service/service_impl.go (L1256-1343)
```go
	var buildWorkflowReference func(nodes []*vo.Node, wf *copiedWorkflow) error
	buildWorkflowReference = func(nodes []*vo.Node, wf *copiedWorkflow) error {
		for _, node := range nodes {
			if node.Type == entity.NodeTypeSubWorkflow.IDStr() {
				var (
					v    *vo.DraftInfo
					wfID int64
					ok   bool
				)
				wfID, err = strconv.ParseInt(node.Data.Inputs.WorkflowID, 10, 64)
				if err != nil {
					return err
				}

				if v, ok = draftWorkflows[wfID]; !ok {
					continue
				}
				if _, ok = wf.refWfs[wfID]; ok {
					continue
				}

				swf := &copiedWorkflow{
					id:        wfID,
					draftInfo: v,
					refWfs:    make(map[int64]*copiedWorkflow),
				}
				wf.refWfs[wfID] = swf
				var subCanvas *vo.Canvas
				err = sonic.UnmarshalString(v.Canvas, &subCanvas)
				if err != nil {
					return err
				}
				err = buildWorkflowReference(subCanvas.Nodes, swf)
				if err != nil {
					return err
				}

			}
			if node.Type == entity.NodeTypeLLM.IDStr() {
				if node.Data.Inputs.LLM != nil && node.Data.Inputs.FCParam != nil && node.Data.Inputs.FCParam.WorkflowFCParam != nil {
					for _, w := range node.Data.Inputs.FCParam.WorkflowFCParam.WorkflowList {
						var (
							v    *vo.DraftInfo
							wfID int64
							ok   bool
						)
						wfID, err = strconv.ParseInt(w.WorkflowID, 10, 64)
						if err != nil {
							return err
						}

						if v, ok = draftWorkflows[wfID]; !ok {
							continue
						}

						if _, ok = wf.refWfs[wfID]; ok {
							continue
						}

						swf := &copiedWorkflow{
							id:        wfID,
							draftInfo: v,
							refWfs:    make(map[int64]*copiedWorkflow),
						}
						wf.refWfs[wfID] = swf
						var subCanvas *vo.Canvas
						err = sonic.UnmarshalString(v.Canvas, &subCanvas)
						if err != nil {
							return err
						}

						err = buildWorkflowReference(subCanvas.Nodes, swf)
						if err != nil {
							return err
						}
					}

				}

			}
			if len(node.Blocks) > 0 {
				err := buildWorkflowReference(node.Blocks, wf)
				if err != nil {
					return err
				}
			}
		}
		return nil
```

**File:** backend/domain/workflow/internal/compose/workflow.go (L331-420)
```go
func (w *Workflow) getInnerWorkflow(ctx context.Context, cNode *schema.CompositeNode) (*innerWorkflowInfo, error) {
	innerNodes := make(map[vo.NodeKey]*schema.NodeSchema)
	for _, n := range cNode.Children {
		innerNodes[n.Key] = n
	}

	// trim the connections, only keep the connections that are related to the inner workflow
	// ignore the cases when we have nested inner workflows, because we do not support nested composite nodes
	innerConnections := make([]*schema.Connection, 0)
	for i := range w.schema.Connections {
		conn := w.schema.Connections[i]
		if _, ok := innerNodes[conn.FromNode]; ok {
			innerConnections = append(innerConnections, conn)
		} else if _, ok := innerNodes[conn.ToNode]; ok {
			innerConnections = append(innerConnections, conn)
		}
	}

	inner := &Workflow{
		workflow:          compose.NewWorkflow[map[string]any, map[string]any](compose.WithGenLocalState(GenState())),
		hierarchy:         w.hierarchy, // we keep the entire hierarchy because inner workflow nodes can refer to parent nodes' outputs
		connections:       innerConnections,
		inner:             true,
		requireCheckpoint: w.requireCheckpoint,
		schema:            w.schema,
	}

	carryOvers := make(map[vo.NodeKey][]*compose.FieldMapping)

	for key := range innerNodes {
		inputsForParent, err := inner.addInnerNode(ctx, innerNodes[key])
		if err != nil {
			return nil, err
		}

		for fromNodeKey, fieldMappings := range inputsForParent {
			if fromNodeKey == cNode.Parent.Key { // refer to parent itself, no need to carry over
				continue
			}

			addFieldMappingsWithDeduplication(carryOvers, fromNodeKey, fieldMappings)
		}
	}

	endDeps, err := inner.resolveDependenciesAsParent(cNode.Parent.Key, cNode.Parent.OutputSources)
	if err != nil {
		return nil, fmt.Errorf("resolve dependencies of parent node: %s failed: %w", cNode.Parent.Key, err)
	}

	n := inner.End()

	for fromNodeKey := range endDeps.inputsFull {
		n.AddInput(string(fromNodeKey))
	}

	for fromNodeKey, fieldMappings := range endDeps.inputs {
		n.AddInput(string(fromNodeKey), fieldMappings...)
	}

	for fromNodeKey := range endDeps.inputsNoDirectDependencyFull {
		n.AddInputWithOptions(string(fromNodeKey), nil, compose.WithNoDirectDependency())
	}

	for fromNodeKey, fieldMappings := range endDeps.inputsNoDirectDependency {
		n.AddInputWithOptions(string(fromNodeKey), fieldMappings, compose.WithNoDirectDependency())
	}

	for i := range endDeps.dependencies {
		n.AddDependency(string(endDeps.dependencies[i]))
	}

	for i := range endDeps.staticValues {
		n.SetStaticValue(endDeps.staticValues[i].path, endDeps.staticValues[i].val)
	}

	var opts []compose.GraphCompileOption
	if inner.requireCheckpoint {
		opts = append(opts, compose.WithCheckPointStore(workflow2.GetRepository()))
	}

	r, err := inner.Compile(ctx, opts...)
	if err != nil {
		return nil, err
	}

	return &innerWorkflowInfo{
		inner:      r,
		carryOvers: carryOvers,
	}, nil
}
```

**File:** frontend/packages/workflow/playground/src/hooks/use-workflow-references.ts (L17-20)
```typescript
/**
 * Gets which other workflows or bots are referenced by the current workflow
 * At present, bots has no data, only workflow.
 */
```

# 举一个**工作流结合向量数据库进行语义检索**的实际例子

## 场景示例:智能产品推荐助手

假设您要构建一个电商智能助手,用户询问产品相关问题时,系统需要从产品知识库中检索相关信息并生成推荐。<cite />

### 工作流设计

**主工作流 - 产品推荐流程**

1. **开始节点**
   - 接收用户输入:"我想找一款适合办公的笔记本电脑,预算8000元左右"

2. **知识库节点(Dataset Node)** - 语义检索
   - 配置知识库:产品规格库、用户评价库、购买指南库 [1](#3-0) 
   - 检索参数配置:
     - `topK`: 6 (返回最相关的6条信息) [2](#3-1) 
     - `minScore`: 0.5 (最低相似度阈值) [3](#3-2) 
     - `strategy`: 混合检索模式(语义+关键词) [4](#3-3) 

3. **LLM 节点** - 生成推荐
   - 输入:用户查询 + 检索到的产品信息
   - 系统提示词:"根据检索到的产品信息,为用户生成个性化推荐"
   - 输出:结构化的产品推荐结果

### 技术实现细节

**向量检索流程:**

1. **查询向量化**
   - 用户输入"适合办公的笔记本电脑,预算8000元"被转换为向量嵌入 [5](#3-4) 

2. **向量相似度搜索**
   - 系统在向量数据库中执行相似度搜索 [6](#3-5) 
   - 使用余弦距离计算相似度分数 [7](#3-6) 

3. **混合检索策略**
   - 同时执行向量检索和全文检索 [8](#3-7) 
   - 向量检索:捕捉语义相似性("办公"→"商务"、"轻薄"等)
   - 全文检索:精确匹配关键词("8000元"、"笔记本")

4. **重排序(Rerank)**
   - 对检索结果进行重排序优化 [9](#3-8) 
   - 过滤低于最小分数阈值的结果 [10](#3-9) 

### 与智能体集成

在 LLM 节点中配置知识库检索功能: [11](#3-10) 

```
用户:"推荐一款办公笔记本"
→ LLM 节点自动触发知识库检索
→ 检索配置:topK=6, minScore=0.5, 启用混合检索
→ 返回最相关的产品信息
→ LLM 基于检索结果生成推荐
→ 输出:"根据您的需求,推荐以下3款产品..."
```

### 支持的向量数据库

系统支持多种向量数据库实现:<cite />

- **Milvus**: 支持稠密向量和稀疏向量的混合检索 [12](#3-11) 
- **OceanBase**: 使用 SQL 优化的向量搜索 [13](#3-12) 
- **VikingDB**: 支持向量化配置和多字段索引 [14](#3-13) 

## 与工作流串联的对比

**工作流串联(审计日志查询)**:
- 多个工作流顺序执行
- 数据在工作流之间传递
- 侧重业务逻辑编排

**工作流+语义检索(产品推荐)**:
- 单个工作流内的知识库节点
- 使用向量相似度匹配信息
- 侧重智能信息检索和理解

## Notes

知识库节点支持多种检索策略配置,包括是否启用 NL2SQL(自然语言转SQL)、查询重写和重排序功能。 [15](#3-14) 向量数据库的配置可以通过环境变量设置,支持 Milvus、VikingDB 和 OceanBase 三种类型。 [16](#3-15)

### Citations

**File:** frontend/packages/workflow/base/src/utils/schema-extractor/__tests__/resource/workflow-schema.ts (L355-365)
```typescript
          datasetParam: [
            {
              name: 'datasetList',
              input: {
                type: 'list',
                schema: { type: 'string' },
                value: {
                  type: 'literal',
                  content: ['7330215302133268524', '7330215302133268524'],
                },
              },
```

**File:** frontend/packages/workflow/base/src/utils/schema-extractor/__tests__/resource/workflow-schema.ts (L368-372)
```typescript
              name: 'topK',
              input: {
                type: 'integer',
                value: { type: 'literal', content: 6 },
              },
```

**File:** frontend/packages/workflow/base/src/utils/schema-extractor/__tests__/resource/workflow-schema.ts (L374-379)
```typescript
            {
              name: 'minScore',
              input: {
                type: 'number',
                value: { type: 'literal', content: 0.5 },
              },
```

**File:** backend/domain/knowledge/service/retrieve.go (L532-542)
```go
	switch retrieveCtx.Strategy.SearchType {
	case knowledgeModel.SearchTypeSemantic:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(vectorRetrieveResult))
	case knowledgeModel.SearchTypeFullText:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(esRetrieveResult))
	case knowledgeModel.SearchTypeHybrid:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(vectorRetrieveResult))
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(esRetrieveResult))
	default:
		retrieveResultArr = append(retrieveResultArr, docs2RerankData(vectorRetrieveResult))
	}
```

**File:** backend/domain/knowledge/service/retrieve.go (L549-557)
```go
	resp, err := k.reranker.Rerank(ctx, &rerank.Request{
		Query: query,
		Data:  retrieveResultArr,
		TopN:  retrieveCtx.Strategy.TopK,
	})
	if err != nil {
		logs.CtxErrorf(ctx, "rerank failed: %v", err)
		return nil, err
	}
```

**File:** backend/domain/knowledge/service/retrieve.go (L561-563)
```go
		if item.Score < ptr.From(retrieveCtx.Strategy.MinScore) {
			continue
		}
```

**File:** backend/infra/document/searchstore/impl/oceanbase/oceanbase_searchstore.go (L99-103)
```go
func (s *oceanbaseSearchStore) Retrieve(ctx context.Context, query string, opts ...retriever.Option) ([]*schema.Document, error) {
	startTime := time.Now()
	defer func() {
		logs.CtxInfof(ctx, "Retrieve operation completed in %v", time.Since(startTime))
	}()
```

**File:** backend/infra/document/searchstore/impl/oceanbase/oceanbase_searchstore.go (L107-110)
```go
	embeddings, err := s.manager.config.Embedding.EmbedStrings(ctx, []string{query})
	if err != nil {
		return nil, fmt.Errorf("[Retrieve] failed to embed query: %w", err)
	}
```

**File:** backend/infra/document/searchstore/impl/oceanbase/oceanbase_searchstore.go (L116-125)
```go
	results, err := s.manager.config.Client.SearchVectors(
		ctx,
		s.collectionName,
		embeddings[0],
		ptr.From(options.TopK),
		0.1,
	)
	if err != nil {
		return nil, fmt.Errorf("[Retrieve] failed to search vectors: %w", err)
	}
```

**File:** backend/infra/oceanbase/oceanbase_official.go (L165-171)
```go
func (c *OceanBaseOfficialClient) SearchVectors(
	ctx context.Context,
	collectionName string,
	queryVector []float64,
	topK int,
	threshold float64,
) ([]VectorResult, error) {
```

**File:** backend/domain/workflow/internal/nodes/llm/llm.go (L522-547)
```go
		if fcParams.KnowledgeFCParam != nil && len(fcParams.KnowledgeFCParam.KnowledgeList) > 0 {
			kwChatModel := workflow.GetRepository().GetKnowledgeRecallChatModel()
			if kwChatModel == nil {
				return nil, fmt.Errorf("workflow builtin chat model for knowledge recall not configured")
			}

			setting := fcParams.KnowledgeFCParam.GlobalSetting
			knowledgeRecallConfig = &KnowledgeRecallConfig{
				ChatModel: kwChatModel,
			}
			searchType, err := toRetrievalSearchType(setting.SearchMode)
			if err != nil {
				return nil, err
			}
			knowledgeRecallConfig.RetrievalStrategy = &RetrievalStrategy{
				RetrievalStrategy: &knowledge.RetrievalStrategy{
					TopK:               ptr.Of(setting.TopK),
					MinScore:           ptr.Of(setting.MinScore),
					SearchType:         searchType,
					EnableNL2SQL:       setting.UseNL2SQL,
					EnableQueryRewrite: setting.UseRewrite,
					EnableRerank:       setting.UseRerank,
				},
				NoReCallReplyMode:            NoReCallReplyMode(setting.NoRecallReplyMode),
				NoReCallReplyCustomizePrompt: setting.NoRecallReplyCustomizePrompt,
			}
```

**File:** backend/infra/document/searchstore/impl/milvus/milvus_searchstore.go (L154-164)
```go
	if enableSparse {
		dense, sparse, err = emb.EmbedStringsHybrid(ctx, []string{query})
		if err != nil {
			return nil, fmt.Errorf("[Retrieve] EmbedStringsHybrid failed, %w", err)
		}
	} else {
		dense, err = emb.EmbedStrings(ctx, []string{query})
		if err != nil {
			return nil, fmt.Errorf("[Retrieve] EmbedStrings failed, %w", err)
		}
	}
```

**File:** backend/infra/document/searchstore/impl/vikingdb/vikingdb_manager.go (L258-277)
```go
		if srcField.Indexing {
			if srcField.Type != searchstore.FieldTypeText {
				return nil, nil, fmt.Errorf("[mapFields] currently only support text field indexing, field=%s", srcField.Name)
			}
			if embConfig.UseVikingEmbedding {
				vt := vikingdb.NewVectorizeTuple().SetDense(m.newVectorizeModelConf(srcField.Name, false))
				if embConfig.EnableHybrid {
					vt = vt.SetSparse(m.newVectorizeModelConf(srcField.Name, true))
				}
				vectorizeOpts = append(vectorizeOpts, vt)
			} else {
				dstFields = append(dstFields, vikingdb.Field{
					FieldName:  denseFieldName(srcField.Name),
					FieldType:  vikingdb.Vector,
					DefaultVal: nil,
					Dim:        m.getDims(),
				})
			}

		}
```

**File:** docker/.env.example (L87-90)
```text
# Settings for VectorStore
# VectorStore type: milvus / vikingdb / oceanbase
# If you want to use vikingdb, you need to set up the vikingdb configuration.
export VECTOR_STORE_TYPE="milvus"
```
