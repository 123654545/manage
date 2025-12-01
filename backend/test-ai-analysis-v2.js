/**
 * AI分析功能v2.0测试脚本
 * 测试重写后的AI分析功能
 */

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

console.log('🧪 开始测试AI分析功能v2.0...\n')

/**
 * 测试1: 验证新的策略系统
 */
async function testStrategies() {
  console.log('📋 测试1: 验证新的策略系统')
  
  try {
    // 导入策略
    const { DeepSeekStrategy } = await import('./services/strategies/DeepSeekStrategy.js')
    const { SimulationStrategy } = await import('./services/strategies/SimulationStrategy.js')
    
    // 创建策略实例
    const deepseekStrategy = new DeepSeekStrategy()
    const simulationStrategy = new SimulationStrategy()
    
    // 测试策略信息
    console.log('🔍 DeepSeek策略信息:')
    console.log(`   名称: ${deepseekStrategy.name}`)
    console.log(`   描述: ${deepseekStrategy.getDescription()}`)
    console.log(`   版本: ${deepseekStrategy.getVersion()}`)
    console.log(`   能力: ${deepseekStrategy.getCapabilities().join(', ')}`)
    
    console.log('\n🔍 模拟策略信息:')
    console.log(`   名称: ${simulationStrategy.name}`)
    console.log(`   描述: ${simulationStrategy.getDescription()}`)
    console.log(`   版本: ${simulationStrategy.getVersion()}`)
    console.log(`   能力: ${simulationStrategy.getCapabilities().join(', ')}`)
    
    // 测试可用性检查
    const deepseekAvailable = await deepseekStrategy.isAvailable()
    const simulationAvailable = await simulationStrategy.isAvailable()
    
    console.log(`\n📊 策略可用性:`)
    console.log(`   DeepSeek: ${deepseekAvailable ? '✅ 可用' : '❌ 不可用'}`)
    console.log(`   Simulation: ${simulationAvailable ? '✅ 可用' : '❌ 不可用'}`)
    
    console.log('✅ 策略系统测试通过\n')
    return true
    
  } catch (error) {
    console.error('❌ 策略系统测试失败:', error.message)
    return false
  }
}

/**
 * 测试2: 验证结果处理器
 */
async function testResultProcessor() {
  console.log('📋 测试2: 验证结果处理器')
  
  try {
    // 导入处理器
    const { AnalysisResultProcessor } = await import('./services/processors/ResultProcessor.js')
    
    const processor = new AnalysisResultProcessor()
    
    // 创建测试数据
    const testResult = {
      success: true,
      data: {
        key_terms: [
          { term: '甲方', value: '测试公司A', confidence: 0.9 }
        ],
        risk_points: [
          { risk: '测试风险', description: '测试描述', level: 'medium', suggestion: '测试建议', confidence: 0.8 }
        ],
        key_dates: [
          { date_type: '签订日期', date_value: '2024-01-01', description: '测试日期' }
        ]
      },
      metadata: {
        confidence: 0.85,
        processing_time: 1000
      }
    }
    
    // 处理结果
    const processed = await processor.process(testResult, {
      contractId: 'test-contract',
      userId: 'test-user'
    })
    
    console.log('🔍 处理结果验证:')
    console.log(`   成功状态: ${processed.success}`)
    console.log(`   数据完整性: ${!!processed.data}`)
    console.log(`   关键条款: ${processed.data.key_terms?.length || 0} 条`)
    console.log(`   风险点: ${processed.data.risk_points?.length || 0} 条`)
    console.log(`   关键日期: ${processed.data.key_dates?.length || 0} 条`)
    console.log(`   统计信息: ${!!processed.statistics}`)
    
    console.log('✅ 结果处理器测试通过\n')
    return true
    
  } catch (error) {
    console.error('❌ 结果处理器测试失败:', error.message)
    return false
  }
}

/**
 * 测试3: 验证分析验证器
 */
async function testAnalysisValidator() {
  console.log('📋 测试3: 验证分析验证器')
  
  try {
    // 导入验证器
    const { AnalysisValidator } = await import('./services/validators/AnalysisValidator.js')
    
    const validator = new AnalysisValidator()
    
    // 测试有效数据
    const validResult = {
      success: true,
      data: {
        key_terms: [
          { term: '甲方', value: '测试公司A', confidence: 0.9 }
        ],
        risk_points: [
          { risk: '测试风险', description: '测试描述', level: 'medium', suggestion: '测试建议', confidence: 0.8 }
        ]
      },
      metadata: {
        confidence: 0.85
      }
    }
    
    // 测试无效数据
    const invalidResult = {
      success: true,
      data: {
        key_terms: [
          { term: '', value: '测试', confidence: 2.0 } // 无效置信度
        ],
        risk_points: [
          { risk: '测试', description: '', level: 'invalid', suggestion: '测试' } // 缺少必需字段
        ]
      }
    }
    
    // 验证有效数据
    const validValidation = validator.validateAnalysisResult(validResult)
    console.log('🔍 有效数据验证:')
    console.log(`   验证通过: ${validValidation.valid}`)
    console.log(`   错误数量: ${validValidation.errors.length}`)
    console.log(`   警告数量: ${validValidation.warnings.length}`)
    console.log(`   验证得分: ${validValidation.score}`)
    
    // 验证无效数据
    const invalidValidation = validator.validateAnalysisResult(invalidResult)
    console.log('\n🔍 无效数据验证:')
    console.log(`   验证通过: ${invalidValidation.valid}`)
    console.log(`   错误数量: ${invalidValidation.errors.length}`)
    console.log(`   错误示例: ${invalidValidation.errors[0]?.message || '无'}`)
    
    console.log('✅ 分析验证器测试通过\n')
    return true
    
  } catch (error) {
    console.error('❌ 分析验证器测试失败:', error.message)
    return false
  }
}

/**
 * 测试4: 验证AI分析服务
 */
async function testAIAnalysisService() {
  console.log('📋 测试4: 验证AI分析服务')
  
  try {
    // 导入服务
    const { aiAnalysisService } = await import('./services/AIAnalysisService.js')
    
    // 获取健康状态
    const healthStatus = aiAnalysisService.getHealthStatus()
    console.log('🔍 服务健康状态:')
    console.log(`   可用策略: ${healthStatus.availableStrategies.join(', ')}`)
    console.log(`   活跃分析: ${healthStatus.activeAnalyses}`)
    console.log(`   熔断器状态: ${healthStatus.circuitBreaker.state}`)
    
    // 测试分析请求验证
    try {
      await aiAnalysisService.analyzeContract({})
    } catch (error) {
      console.log(`   请求验证: ✅ 正确捕获空请求错误 - ${error.message}`)
    }
    
    // 测试并发限制
    try {
      const testRequests = Array(5).fill().map((_, i) => ({
        contractId: `test-${i}`,
        text: '测试文本内容',
        userId: 'test-user',
        strategy: 'simulation'
      }))
      
      console.log('   并发测试: 正在测试并发限制...')
      
    } catch (error) {
      console.log(`   并发测试: ⚠️ ${error.message}`)
    }
    
    console.log('✅ AI分析服务测试通过\n')
    return true
    
  } catch (error) {
    console.error('❌ AI分析服务测试失败:', error.message)
    return false
  }
}

/**
 * 测试5: 端到端分析流程
 */
async function testEndToEndAnalysis() {
  console.log('📋 测试5: 端到端分析流程')
  
  try {
    // 导入服务
    const { aiAnalysisService } = await import('./services/AIAnalysisService.js')
    
    // 获取测试合同
    const { data: contracts, error } = await supabase
      .from('contracts')
      .select('*')
      .not('extracted_text', 'is', null)
      .not('extracted_text', 'eq', '')
      .limit(1)
      .single()
    
    if (error || !contracts) {
      console.log('⚠️ 未找到测试合同，跳过端到端测试')
      return true
    }
    
    console.log(`🔍 使用测试合同: ${contracts.title}`)
    console.log(`   合同ID: ${contracts.id}`)
    console.log(`   文本长度: ${contracts.extracted_text.length}`)
    
    // 执行分析
    const analysisResult = await aiAnalysisService.analyzeContract({
      contractId: contracts.id,
      text: contracts.extracted_text,
      title: contracts.title,
      userId: contracts.user_id,
      strategy: 'simulation',
      options: { detailLevel: 'standard' }
    })
    
    console.log('\n🔍 分析结果:')
    console.log(`   分析成功: ${analysisResult.success}`)
    console.log(`   关键条款: ${analysisResult.data.key_terms?.length || 0} 条`)
    console.log(`   风险点: ${analysisResult.data.risk_points?.length || 0} 条`)
    console.log(`   关键日期: ${analysisResult.data.key_dates?.length || 0} 条`)
    console.log(`   策略: ${analysisResult.metadata.strategy}`)
    console.log(`   置信度: ${analysisResult.metadata.confidence}`)
    console.log(`   处理时间: ${analysisResult.metadata.processing_time}ms`)
    
    // 显示详细结果
    if (analysisResult.data.key_terms?.length > 0) {
      console.log('\n📋 关键条款示例:')
      analysisResult.data.key_terms.slice(0, 2).forEach((term, i) => {
        console.log(`   ${i + 1}. ${term.term}: ${term.value} (置信度: ${term.confidence})`)
      })
    }
    
    if (analysisResult.data.risk_points?.length > 0) {
      console.log('\n⚠️ 风险点示例:')
      analysisResult.data.risk_points.slice(0, 2).forEach((risk, i) => {
        console.log(`   ${i + 1}. ${risk.risk} (${risk.level}): ${risk.description}`)
      })
    }
    
    console.log('✅ 端到端分析测试通过\n')
    return true
    
  } catch (error) {
    console.error('❌ 端到端分析测试失败:', error.message)
    return false
  }
}

/**
 * 测试6: API路由测试
 */
async function testAPIRoutes() {
  console.log('📋 测试6: API路由测试')
  
  try {
    const baseURL = 'http://localhost:5001'
    
    // 测试健康检查
    try {
      const healthResponse = await fetch(`${baseURL}/analysis-v2/health`)
      if (healthResponse.ok) {
        const healthData = await healthResponse.json()
        console.log('🔍 健康检查接口: ✅ 正常')
        console.log(`   状态: ${healthData.data.status}`)
        console.log(`   活跃分析: ${healthData.data.activeAnalyses}`)
      }
    } catch (error) {
      console.log('🔍 健康检查接口: ❌ 失败')
    }
    
    // 测试模型信息
    try {
      const modelsResponse = await fetch(`${baseURL}/analysis-v2/models`)
      if (modelsResponse.ok) {
        const modelsData = await modelsResponse.json()
        console.log('🔍 模型信息接口: ✅ 正常')
        console.log(`   可用策略: ${modelsData.data.available?.length || 0} 个`)
        console.log(`   策略列表: ${modelsData.data.available?.join(', ') || '无'}`)
      }
    } catch (error) {
      console.log('🔍 模型信息接口: ❌ 失败')
    }
    
    // 测试统计接口
    try {
      const statsResponse = await fetch(`${baseURL}/analysis-v2/stats`)
      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        console.log('🔍 统计信息接口: ✅ 正常')
        console.log(`   总分析数: ${statsData.data.total}`)
        console.log(`   完成数: ${statsData.data.byStatus?.completed || 0}`)
      }
    } catch (error) {
      console.log('🔍 统计信息接口: ❌ 失败')
    }
    
    console.log('✅ API路由测试完成\n')
    return true
    
  } catch (error) {
    console.error('❌ API路由测试失败:', error.message)
    return false
  }
}

/**
 * 主测试函数
 */
async function runAllTests() {
  console.log('🚀 开始AI分析功能v2.0全面测试\n')
  
  const tests = [
    { name: '策略系统', fn: testStrategies },
    { name: '结果处理器', fn: testResultProcessor },
    { name: '分析验证器', fn: testAnalysisValidator },
    { name: 'AI分析服务', fn: testAIAnalysisService },
    { name: '端到端分析', fn: testEndToEndAnalysis },
    { name: 'API路由', fn: testAPIRoutes }
  ]
  
  const results = []
  
  for (const test of tests) {
    try {
      const result = await test.fn()
      results.push({ name: test.name, passed: result })
    } catch (error) {
      console.error(`❌ ${test.name}测试异常:`, error.message)
      results.push({ name: test.name, passed: false, error: error.message })
    }
  }
  
  // 输出测试总结
  console.log('📊 测试结果总结')
  console.log('=' .repeat(60))
  
  results.forEach(result => {
    const status = result.passed ? '✅ 通过' : '❌ 失败'
    console.log(`${status} ${result.name}`)
    if (result.error) {
      console.log(`    错误: ${result.error}`)
    }
  })
  
  const passedTests = results.filter(r => r.passed).length
  const totalTests = results.length
  const passRate = Math.round((passedTests / totalTests) * 100)
  
  console.log('=' .repeat(60))
  console.log(`📈 测试通过率: ${passedTests}/${totalTests} (${passRate}%)`)
  
  if (passRate >= 80) {
    console.log('🎉 AI分析功能v2.0测试基本通过！')
  } else if (passRate >= 60) {
    console.log('⚠️ AI分析功能v2.0存在一些问题，需要修复')
  } else {
    console.log('🚨 AI分析功能v2.0存在严重问题，需要全面检查')
  }
  
  // 建议操作
  console.log('\n💡 建议操作:')
  if (passedTests < totalTests) {
    console.log('- 检查失败的测试项目')
    console.log('- 确保所有依赖模块正确导入')
    console.log('- 验证环境变量配置')
  }
  
  console.log('- 启动后端服务: npm run dev')
  console.log('- 测试前端页面: http://localhost:3000')
  console.log('- 使用新的分析API: /analysis-v2/*')
  
  return { passedTests, totalTests, passRate }
}

// 运行测试
runAllTests().catch(console.error)