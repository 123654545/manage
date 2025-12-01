import { supabaseAdmin } from './config/database.js'

/**
 * 模拟AI分析
 */
async function simulateAnalysis(text) {
  console.log('使用模拟AI分析...')
  
  const keyTerms = [
    { term: '甲方', value: '示例甲方公司', confidence: 0.8 },
    { term: '乙方', value: '示例乙方公司', confidence: 0.8 },
    { term: '合同金额', value: '¥100,000.00', confidence: 0.9 }
  ]

  const riskPoints = [{
    risk: '自动续约风险',
    description: '合同包含自动续约条款，如果不主动取消将在到期后自动延续，可能导致不必要的合同义务延续',
    level: 'medium',
    suggestion: '建议在合同到期前30-60天发送书面通知明确表示不续约',
    confidence: 0.75,
    related_clause: '自动续约条款',
    legal_basis: '《合同法》第46条规定',
    impact_level: '一般'
  }]

  return {
    success: true,
    data: {
      key_terms: keyTerms,
      risk_points: riskPoints,
      key_dates: []
    },
    metadata: {
      model: 'simulate',
      analyzed_at: new Date().toISOString(),
      confidence: 0.7
    }
  }
}

async function simpleAnalysisUpdate() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('简单分析更新测试...\n')

  try {
    // 1. 获取合同
    const { data: contract, error: contractError } = await supabaseAdmin
      .from('contracts')
      .select('*')
      .eq('id', contractId)
      .single()

    if (contractError || !contract) {
      console.error('合同不存在:', contractError)
      return
    }

    console.log('✅ 合同获取成功')
    console.log('文本长度:', contract.extracted_text?.length || 0)

    // 2. 执行分析
    const result = await simulateAnalysis(contract.extracted_text, contract.title)
    console.log('✅ 分析完成')
    console.log('关键条款:', result.data?.key_terms?.length || 0)
    console.log('风险点:', result.data?.risk_points?.length || 0)

    // 3. 更新分析记录（只使用存在的字段）
    const updateData = {
      key_terms: result.data?.key_terms || [],
      risk_points: result.data?.risk_points || [],
      key_dates: result.data?.key_dates || [],
      status: 'completed',
      error_message: null,
      analysis_method: 'simulate',
      confidence_score: result.metadata?.confidence || 0.7
    }

    const { error: updateError } = await supabaseAdmin
      .from('contract_analyses')
      .update(updateData)
      .eq('contract_id', contractId)

    if (updateError) {
      console.error('❌ 更新失败:', updateError)
      return
    }

    console.log('✅ 分析结果已更新')

    // 4. 验证
    const { data: finalAnalysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .single()

    if (finalAnalysis && finalAnalysis.status === 'completed') {
      console.log('\n🎉 分析成功完成！')
      console.log('最终状态:', finalAnalysis.status)
      console.log('关键条款:', finalAnalysis.key_terms?.length || 0)
      console.log('风险点:', finalAnalysis.risk_points?.length || 0)
      
      console.log('\n✅ 前端应该能正常显示分析结果了！')
      console.log('请刷新页面并查看合同详情')
    } else {
      console.log('❌ 验证失败')
    }

  } catch (error) {
    console.error('分析更新出错:', error)
  }
}

simpleAnalysisUpdate().catch(console.error)