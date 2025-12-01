import { supabaseAdmin } from './config/database.js'

async function createAnalysisRecord() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log(`为合同 ${contractId} 创建分析记录...\n`)

  // 首先检查合同是否存在
  const { data: contract, error: contractError } = await supabaseAdmin
    .from('contracts')
    .select('id, user_id, title')
    .eq('id', contractId)
    .single()

  if (contractError || !contract) {
    console.error('合同不存在:', contractError)
    return
  }

  console.log('合同信息:', contract)

  // 创建分析记录
  const { data: analysis, error } = await supabaseAdmin
    .from('contract_analyses')
    .insert({
      contract_id: contractId,
      status: 'pending',
      analysis_type: 'contract_analysis',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single()

  if (error) {
    console.error('创建分析记录失败:', error)
  } else {
    console.log('✅ 分析记录创建成功:')
    console.log('分析记录ID:', analysis.id)
    console.log('状态:', analysis.status)
    console.log('创建时间:', analysis.created_at)
  }
}

createAnalysisRecord().catch(console.error)