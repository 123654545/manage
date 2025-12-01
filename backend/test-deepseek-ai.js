import axios from 'axios'
import { deepseekAPI } from './config/ai.js'

async function testDeepSeekAI() {
  console.log('🔍 测试DeepSeek AI分析功能...\n')

  // 1. 检查API配置
  console.log('1. 检查API配置状态')
  const modelInfo = deepseekAPI.getModelInfo()
  console.log('📋 模型信息:')
  console.log('   提供商:', modelInfo.provider)
  console.log('   模型:', modelInfo.model)
  console.log('   是否启用:', modelInfo.enabled)
  console.log('   功能特性:', modelInfo.features.join(', '))

  if (!modelInfo.enabled) {
    console.log('❌ DeepSeek API未启用')
    return
  }

  // 2. 测试健康检查
  console.log('\n2. 测试API健康检查...')
  try {
    const isHealthy = await deepseekAPI.checkHealth()
    console.log(isHealthy ? '✅ API健康检查通过' : '❌ API健康检查失败')
  } catch (error) {
    console.log('❌ 健康检查出错:', error.message)
  }

  // 3. 测试合同分析功能
  console.log('\n3. 测试合同分析功能...')
  const testText = `
简易劳务合同

甲方：北京科技有限公司
乙方：张三

合同金额：人民币10万元
服务期限：2024年1月1日至2025年12月31日
自动续约：本合同到期前30天未提出异议，将自动续约一年

违约责任：任何一方违约，应向守约方支付合同总金额30%的违约金。

保密义务：乙方应对合同内容保密，保密期限为合同终止后5年。
  `.trim()

  try {
    console.log('📄 开始分析测试合同文本...')
    console.log('文本长度:', testText.length, '字符')
    
    const result = await deepseekAPI.analyzeContract(testText, '简易劳务合同测试')
    
    if (result.success) {
      console.log('\n✅ AI分析成功!')
      console.log('📊 分析结果统计:')
      console.log('   关键条款数量:', result.data?.key_terms?.length || 0)
      console.log('   风险点数量:', result.data?.risk_points?.length || 0)
      console.log('   关键日期数量:', result.data?.key_dates?.length || 0)
      console.log('   整体置信度:', result.metadata?.confidence || 'N/A')
      
      if (result.data?.key_terms && result.data.key_terms.length > 0) {
        console.log('\n📝 识别的关键条款:')
        result.data.key_terms.forEach((term, index) => {
          console.log(`   ${index + 1}. ${term.term}: ${term.value} (置信度: ${term.confidence})`)
        })
      }
      
      if (result.data?.risk_points && result.data.risk_points.length > 0) {
        console.log('\n⚠️ 识别的风险点:')
        result.data.risk_points.forEach((risk, index) => {
          console.log(`   ${index + 1}. ${risk.risk} (${risk.level}): ${risk.description.substring(0, 50)}...`)
        })
      }
      
      console.log('\n🎉 DeepSeek AI分析功能完全正常!')
      
    } else {
      console.log('❌ AI分析返回失败结果:', result.message)
    }
    
  } catch (error) {
    console.log('❌ AI分析测试失败:', error.message)
    if (error.code) {
      console.log('错误代码:', error.code)
    }
    if (error.response?.status) {
      console.log('HTTP状态:', error.response.status)
      console.log('错误详情:', error.response.data)
    }
  }

  // 4. 测试熔断器状态
  console.log('\n4. 检查熔断器状态...')
  try {
    const { deepseekCircuitBreaker } = await import('./middleware/circuitBreaker.js')
    const circuitState = deepseekCircuitBreaker.getState()
    console.log('🔧 熔断器状态:')
    console.log('   状态:', circuitState.state)
    console.log('   失败次数:', circuitState.failureCount)
    console.log('   最后失败时间:', circuitState.lastFailureTime || '无')
  } catch (error) {
    console.log('⚠️ 无法获取熔断器状态:', error.message)
  }
}

// 测试通过实际API调用
testDeepSeekAI().catch(console.error)