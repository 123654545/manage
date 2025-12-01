import { supabaseAdmin } from './config/database.js'

async function checkAnalysisRecords() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log(`检查合同 ${contractId} 的分析记录...\n`)

  // 检查分析记录
  const { data: analyses, error } = await supabaseAdmin
    .from('contract_analyses')
    .select('*')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('查询分析记录失败:', error)
    return
  }

  console.log(`合同 ${contractId} 共有 ${analyses?.length || 0} 条分析记录:\n`)
  
  if (analyses && analyses.length > 0) {
    analyses.forEach((analysis, index) => {
      console.log(`${index + 1}. 分析记录ID: ${analysis.id}`)
      console.log(`   状态: ${analysis.status}`)
      console.log(`   错误信息: ${analysis.error_message || '无'}`)
      console.log(`   创建时间: ${analysis.created_at}`)
      console.log(`   更新时间: ${analysis.updated_at}`)
      console.log('')
    })
  } else {
    console.log('该合同没有分析记录，需要创建新的分析记录')
  }
}

checkAnalysisRecords().catch(console.error)