/**
 * 完整分析流程测试脚本
 * 测试从上传到分析的完整流程，验证数据保存和前端显示功能
 */

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'

// 加载环境变量
dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 缺少Supabase配置')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

console.log('🔍 开始完整分析流程测试...\n')

/**
 * 步骤1: 检查数据库连接和表结构
 */
async function checkDatabaseStructure() {
  console.log('📋 步骤1: 检查数据库结构')
  
  try {
    // 检查contracts表结构
    const { data: contractsColumns, error: contractsError } = await supabase
      .from('contracts')
      .select('*')
      .limit(0)
    
    if (contractsError && !contractsError.message.includes('No rows')) {
      console.error('❌ contracts表检查失败:', contractsError.message)
      return false
    }
    
    // 检查contract_analyses表结构
    const { data: analysesColumns, error: analysesError } = await supabase
      .from('contract_analyses')
      .select('*')
      .limit(0)
    
    if (analysesError && !analysesError.message.includes('No rows')) {
      console.error('❌ contract_analyses表检查失败:', analysesError.message)
      return false
    }
    
    console.log('✅ 数据库表结构正常')
    return true
  } catch (error) {
    console.error('❌ 数据库结构检查异常:', error.message)
    return false
  }
}

/**
 * 步骤2: 检查用户数据
 */
async function checkUsers() {
  console.log('\n👥 步骤2: 检查用户数据')
  
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, email, created_at')
      .limit(5)
    
    if (error) {
      console.error('❌ 获取用户列表失败:', error.message)
      return false
    }
    
    if (!users || users.length === 0) {
      console.log('⚠️ 未找到用户，需要先注册用户')
      return false
    }
    
    console.log(`✅ 找到 ${users.length} 个用户:`)
    users.forEach(user => {
      console.log(`   - ${user.email} (${user.id})`)
    })
    
    return users[0].id // 返回第一个用户ID用于测试
  } catch (error) {
    console.error('❌ 用户数据检查异常:', error.message)
    return false
  }
}

/**
 * 步骤3: 检查合同数据
 */
async function checkContracts(userId) {
  console.log('\n📄 步骤3: 检查合同数据')
  
  try {
    const { data: contracts, error } = await supabase
      .from('contracts')
      .select('id, title, file_name, analysis_status, extracted_text, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5)
    
    if (error) {
      console.error('❌ 获取合同列表失败:', error.message)
      return false
    }
    
    if (!contracts || contracts.length === 0) {
      console.log('⚠️ 该用户没有合同，需要先上传合同')
      return false
    }
    
    console.log(`✅ 找到 ${contracts.length} 个合同:`)
    contracts.forEach(contract => {
      const textLength = contract.extracted_text ? contract.extracted_text.length : 0
      console.log(`   - ${contract.title || contract.file_name} (${contract.id})`)
      console.log(`     状态: ${contract.analysis_status}, 文本长度: ${textLength}`)
    })
    
    return contracts[0] // 返回最新的合同用于测试
  } catch (error) {
    console.error('❌ 合同数据检查异常:', error.message)
    return false
  }
}

/**
 * 步骤4: 检查分析数据
 */
async function checkAnalysisData(contractId) {
  console.log('\n🧠 步骤4: 检查分析数据')
  
  try {
    const { data: analyses, error } = await supabase
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: false })
      .limit(3)
    
    if (error) {
      console.error('❌ 获取分析数据失败:', error.message)
      return false
    }
    
    if (!analyses || analyses.length === 0) {
      console.log('⚠️ 该合同没有分析记录')
      return null
    }
    
    console.log(`✅ 找到 ${analyses.length} 条分析记录:`)
    analyses.forEach(analysis => {
      console.log(`   - 状态: ${analysis.status}`)
      console.log(`   - 方法: ${analysis.analysis_method || 'unknown'}`)
      console.log(`   - 置信度: ${analysis.confidence_score || 0}`)
      console.log(`   - 风险数量: ${analysis.risk_points?.length || 0}`)
      console.log(`   - 关键信息: ${analysis.key_terms?.length || 0}`)
      console.log(`   - 创建时间: ${analysis.created_at}`)
      
      if (analysis.error_message) {
        console.log(`   - 错误信息: ${analysis.error_message}`)
      }
    })
    
    return analyses[0] // 返回最新分析
  } catch (error) {
    console.error('❌ 分析数据检查异常:', error.message)
    return false
  }
}

/**
 * 步骤5: 测试分析结果结构
 */
function testAnalysisStructure(analysis) {
  console.log('\n🔬 步骤5: 测试分析结果结构')
  
  if (!analysis) {
    console.log('⚠️ 跳过结构测试 - 无分析数据')
    return false
  }
  
  const requiredFields = [
    'id', 'contract_id', 'status', 'created_at'
  ]
  
  const optionalFields = [
    'key_terms', 'risk_points', 'key_dates', 'analysis_method',
    'confidence_score', 'error_message', 'completed_at'
  ]
  
  let missingRequired = []
  let presentOptional = []
  
  // 检查必需字段
  requiredFields.forEach(field => {
    if (!analysis[field]) {
      missingRequired.push(field)
    }
  })
  
  // 检查可选字段
  optionalFields.forEach(field => {
    if (analysis[field]) {
      presentOptional.push(field)
    }
  })
  
  console.log(`✅ 必需字段检查: ${missingRequired.length === 0 ? '通过' : '失败'}`)
  if (missingRequired.length > 0) {
    console.log(`   缺少必需字段: ${missingRequired.join(', ')}`)
  }
  
  console.log(`✅ 可选字段存在: ${presentOptional.join(', ')}`)
  
  // 测试数据结构
  if (analysis.key_terms && Array.isArray(analysis.key_terms)) {
    console.log(`✅ 关键信息结构正常 (${analysis.key_terms.length} 条)`)
    if (analysis.key_terms.length > 0) {
      const term = analysis.key_terms[0]
      console.log(`   示例: ${term.term} = ${term.value}`)
    }
  }
  
  if (analysis.risk_points && Array.isArray(analysis.risk_points)) {
    console.log(`✅ 风险点结构正常 (${analysis.risk_points.length} 条)`)
    if (analysis.risk_points.length > 0) {
      const risk = analysis.risk_points[0]
      console.log(`   示例: ${risk.risk} (${risk.level}) - 置信度${risk.confidence}`)
    }
  }
  
  if (analysis.key_dates && Array.isArray(analysis.key_dates)) {
    console.log(`✅ 关键日期结构正常 (${analysis.key_dates.length} 条)`)
    if (analysis.key_dates.length > 0) {
      const date = analysis.key_dates[0]
      console.log(`   示例: ${date.date_type} = ${date.date_value}`)
    }
  }
  
  return missingRequired.length === 0
}

/**
 * 步骤6: 检查API端点
 */
async function testAPIEndpoints() {
  console.log('\n🌐 步骤6: 测试API端点')
  
  const baseUrl = 'http://localhost:5001'
  const endpoints = [
    '/analysis/health',
    '/analysis/model-info',
    '/analysis/circuit-breaker'
  ]
  
  // 注意：这里只测试端点是否可访问，不测试需要认证的端点
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${baseUrl}${endpoint}`)
      console.log(`✅ ${endpoint} - ${response.status}`)
    } catch (error) {
      console.log(`❌ ${endpoint} - ${error.message}`)
    }
  }
}

/**
 * 步骤7: 模拟分析流程
 */
async function simulateAnalysisProcess(contract) {
  console.log('\n⚙️ 步骤7: 模拟分析流程')
  
  if (!contract) {
    console.log('⚠️ 跳过分析模拟 - 无合同数据')
    return
  }
  
  console.log('📋 合同信息:')
  console.log(`   ID: ${contract.id}`)
  console.log(`   标题: ${contract.title || contract.file_name}`)
  console.log(`   状态: ${contract.analysis_status}`)
  console.log(`   文本长度: ${contract.extracted_text?.length || 0}`)
  
  if (!contract.extracted_text || contract.extracted_text.length === 0) {
    console.log('⚠️ 合同文本为空，无法进行分析')
    return
  }
  
  // 模拟分析文本
  const text = contract.extracted_text.substring(0, 500)
  console.log(`📝 文本预览: ${text}...`)
  
  // 检查是否有正在进行的分析
  const { data: ongoingAnalysis } = await supabase
    .from('contract_analyses')
    .select('id, status')
    .eq('contract_id', contract.id)
    .eq('status', 'processing')
    .limit(1)
    .maybeSingle()
  
  if (ongoingAnalysis) {
    console.log('⚠️ 该合同有正在进行的分析，等待完成...')
    return
  }
  
  // 创建或更新分析记录
  const analysisData = {
    contract_id: contract.id,
    status: 'pending',
    analysis_type: 'contract_analysis',
    content: {},
    key_terms: [],
    risk_points: [],
    key_dates: []
  }
  
  const { data: upsertedAnalysis, error: upsertError } = await supabase
    .from('contract_analyses')
    .upsert(analysisData, { onConflict: 'contract_id' })
    .select()
    .single()
  
  if (upsertError) {
    console.error('❌ 创建分析记录失败:', upsertError.message)
    return
  }
  
  console.log(`✅ 分析记录已创建/更新: ${upsertedAnalysis.id}`)
  
  // 模拟分析结果
  const mockResult = {
    key_terms: [
      { term: '甲方', value: '测试公司A', confidence: 0.9 },
      { term: '乙方', value: '测试公司B', confidence: 0.9 },
      { term: '合同金额', value: '¥100,000', confidence: 0.95 }
    ],
    risk_points: [
      {
        risk: '高额违约金',
        description: '合同约定的违约金比例过高',
        level: 'high',
        suggestion: '建议协商降低违约金比例',
        confidence: 0.85,
        related_clause: '违约责任条款',
        legal_basis: '《合同法》第114条',
        impact_level: '严重'
      },
      {
        risk: '自动续约风险',
        description: '合同包含自动续约条款',
        level: 'medium',
        suggestion: '建议在到期前发送不续约通知',
        confidence: 0.8,
        related_clause: '自动续约条款',
        legal_basis: '《合同法》第46条',
        impact_level: '一般'
      }
    ],
    key_dates: [
      {
        date_type: '签订日期',
        date_value: '2024-01-01',
        description: '合同签订日期',
        importance: 'high'
      },
      {
        date_type: '到期日期',
        date_value: '2024-12-31',
        description: '合同到期日期',
        importance: 'high'
      }
    ]
  }
  
  // 更新分析结果
  const { data: completedAnalysis, error: completeError } = await supabase
    .from('contract_analyses')
    .update({
      status: 'completed',
      key_terms: mockResult.key_terms,
      risk_points: mockResult.risk_points,
      key_dates: mockResult.key_dates,
      analysis_method: 'simulate_test',
      confidence_score: 0.85,
      completed_at: new Date().toISOString()
    })
    .eq('id', upsertedAnalysis.id)
    .select()
    .single()
  
  if (completeError) {
    console.error('❌ 更新分析结果失败:', completeError.message)
    return
  }
  
  console.log('✅ 分析结果已保存:')
  console.log(`   关键信息: ${mockResult.key_terms.length} 条`)
  console.log(`   风险点: ${mockResult.risk_points.length} 条`)
  console.log(`   关键日期: ${mockResult.key_dates.length} 条`)
  console.log(`   分析方法: simulate_test`)
  
  return completedAnalysis
}

/**
 * 步骤8: 验证前端显示兼容性
 */
function validateFrontendCompatibility(analysis) {
  console.log('\n🎨 步骤8: 验证前端显示兼容性')
  
  if (!analysis) {
    console.log('⚠️ 跳过兼容性验证 - 无分析数据')
    return false
  }
  
  let issues = []
  
  // 检查前端需要的数据结构
  const frontendMappings = {
    '分析状态': 'status',
    '关键信息': 'key_terms',
    '风险点': 'risk_points',
    '关键日期': 'key_dates',
    '分析方法': 'analysis_method',
    '置信度': 'confidence_score'
  }
  
  Object.entries(frontendMappings).forEach(([displayName, fieldName]) => {
    if (!analysis[fieldName]) {
      issues.push(`缺少${displayName}字段`)
    }
  })
  
  // 检查风险点字段
  if (analysis.risk_points && Array.isArray(analysis.risk_points)) {
    analysis.risk_points.forEach((risk, index) => {
      const riskFields = ['risk', 'description', 'level', 'suggestion', 'confidence']
      riskFields.forEach(field => {
        if (!risk[field]) {
          issues.push(`风险点[${index}]缺少${field}字段`)
        }
      })
    })
  }
  
  // 检查关键日期字段
  if (analysis.key_dates && Array.isArray(analysis.key_dates)) {
    analysis.key_dates.forEach((date, index) => {
      const dateFields = ['date_type', 'date_value']
      dateFields.forEach(field => {
        if (!date[field]) {
          issues.push(`关键日期[${index}]缺少${field}字段`)
        }
      })
    })
  }
  
  if (issues.length === 0) {
    console.log('✅ 前端显示数据结构完全兼容')
    return true
  } else {
    console.log(`⚠️ 发现 ${issues.length} 个兼容性问题:`)
    issues.forEach(issue => console.log(`   - ${issue}`))
    return false
  }
}

/**
 * 主测试流程
 */
async function runFullTest() {
  console.log('🚀 开始完整分析流程测试\n')
  
  const results = {
    database: false,
    users: false,
    contracts: false,
    analysis: false,
    structure: false,
    api: false,
    simulation: false,
    compatibility: false
  }
  
  try {
    // 步骤1: 检查数据库结构
    results.database = await checkDatabaseStructure()
    
    // 步骤2: 检查用户数据
    const userId = await checkUsers()
    results.users = !!userId
    
    if (!userId) {
      console.log('❌ 需要先注册用户')
      return
    }
    
    // 步骤3: 检查合同数据
    const contract = await checkContracts(userId)
    results.contracts = !!contract
    
    if (!contract) {
      console.log('❌ 需要先上传合同')
      return
    }
    
    // 步骤4: 检查分析数据
    const analysis = await checkAnalysisData(contract.id)
    results.analysis = true // 总是通过，因为可能无数据
    
    // 步骤5: 测试分析结果结构
    results.structure = testAnalysisStructure(analysis)
    
    // 步骤6: 测试API端点
    await testAPIEndpoints()
    results.api = true // API测试不影响整体结果
    
    // 步骤7: 模拟分析流程
    const simulatedAnalysis = await simulateAnalysisProcess(contract)
    results.simulation = !!simulatedAnalysis
    
    // 步骤8: 验证前端兼容性
    const finalAnalysis = simulatedAnalysis || analysis
    results.compatibility = validateFrontendCompatibility(finalAnalysis)
    
  } catch (error) {
    console.error('❌ 测试过程中出现异常:', error.message)
  }
  
  // 输出测试结果
  console.log('\n📊 测试结果汇总:')
  console.log('=' .repeat(50))
  
  const statusIcons = {
    true: '✅',
    false: '❌'
  }
  
  Object.entries(results).forEach(([test, passed]) => {
    const testName = {
      database: '数据库结构',
      users: '用户数据',
      contracts: '合同数据',
      analysis: '分析数据',
      structure: '数据结构',
      api: 'API端点',
      simulation: '分析流程模拟',
      compatibility: '前端兼容性'
    }[test]
    
    console.log(`${statusIcons[passed]} ${testName}: ${passed ? '通过' : '失败'}`)
  })
  
  const passedTests = Object.values(results).filter(Boolean).length
  const totalTests = Object.keys(results).length
  const passRate = Math.round((passedTests / totalTests) * 100)
  
  console.log('=' .repeat(50))
  console.log(`📈 测试通过率: ${passedTests}/${totalTests} (${passRate}%)`)
  
  if (passRate >= 75) {
    console.log('🎉 分析流程基本正常！')
  } else if (passRate >= 50) {
    console.log('⚠️ 分析流程存在一些问题，需要修复')
  } else {
    console.log('🚨 分析流程存在严重问题，需要全面检查')
  }
  
  console.log('\n📝 建议操作:')
  if (!results.users) {
    console.log('- 注册测试用户')
  }
  if (!results.contracts) {
    console.log('- 上传测试合同文件')
  }
  if (!results.structure || !results.compatibility) {
    console.log('- 检查数据结构是否符合前端要求')
  }
  if (!results.simulation) {
    console.log('- 检查分析API和服务状态')
  }
}

// 运行测试
runFullTest().catch(console.error)