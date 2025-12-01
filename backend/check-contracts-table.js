import { supabaseAdmin } from './config/database.js'

async function checkContracts() {
  console.log('检查数据库中的合同数据...\n')

  // 检查所有合同
  const { data: contracts, error } = await supabaseAdmin
    .from('contracts')
    .select('id, title, user_id, created_at, analysis_status')
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) {
    console.error('查询合同失败:', error)
    return
  }

  console.log(`数据库中共有 ${contracts?.length || 0} 个合同:\n`)
  
  if (contracts && contracts.length > 0) {
    contracts.forEach((contract, index) => {
      console.log(`${index + 1}. ID: ${contract.id}`)
      console.log(`   标题: ${contract.title}`)
      console.log(`   用户ID: ${contract.user_id}`)
      console.log(`   分析状态: ${contract.analysis_status}`)
      console.log(`   创建时间: ${contract.created_at}`)
      console.log('')
    })
  } else {
    console.log('数据库中没有合同数据')
  }

  // 检查特定合同ID是否存在
  const targetId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  console.log(`\n检查特定合同ID是否存在: ${targetId}`)
  
  const { data: targetContract, error: targetError } = await supabaseAdmin
    .from('contracts')
    .select('*')
    .eq('id', targetId)
    .single()

  if (targetError) {
    console.log(`合同ID ${targetId} 不存在`)
  } else {
    console.log(`合同ID ${targetId} 存在:`)
    console.log(JSON.stringify(targetContract, null, 2))
  }
}

checkContracts().catch(console.error)