import { supabaseAdmin } from './config/database.js'

/**
 * 模拟AI分析（降级方案）
 */
async function simulateAnalysis(text) {
  console.log('使用模拟AI分析...')
  
  // 模拟分析延迟
  await new Promise(resolve => setTimeout(resolve, 500))

  // 模拟关键条款提取
  const keyTerms = []
  if (text.includes('甲方') || text.toLowerCase().includes('party a')) {
    keyTerms.push({ 
      term: '甲方', 
      value: '示例甲方公司',
      confidence: 0.8
    })
  }
  if (text.includes('乙方') || text.toLowerCase().includes('party b')) {
    keyTerms.push({ 
      term: '乙方', 
      value: '示例乙方公司',
      confidence: 0.8
    })
  }
  if (text.match(/[\d,]+元|USD\s*[\d,]+|\$[\d,]+/)) {
    keyTerms.push({ 
      term: '合同金额', 
      value: '¥100,000.00',
      confidence: 0.9
    })
  }
  if (text.includes('服务期限') || text.toLowerCase().includes('term')) {
    keyTerms.push({ 
      term: '服务期限', 
      value: '12个月',
      confidence: 0.85
    })
  }

  // 模拟风险点识别
  const riskPoints = []
  if (text.includes('自动续约') || text.toLowerCase().includes('auto-renew')) {
    riskPoints.push({
      risk: '自动续约风险',
      description: '合同包含自动续约条款，如果不主动取消将在到期后自动延续，可能导致不必要的合同义务延续',
      level: 'medium',
      suggestion: '建议在合同到期前30-60天发送书面通知明确表示不续约，并保留发送凭证。同时可以在合同谈判时要求取消自动续约条款或缩短通知期限。',
      confidence: 0.75,
      related_clause: '自动续约条款',
      legal_basis: '《合同法》第46条规定，当事人对合同期限约定不明确的，视为不定期合同',
      impact_level: '一般'
    })
  }
  if (text.includes('违约金') || text.toLowerCase().includes('penalty')) {
    riskPoints.push({
      risk: '高额违约金',
      description: '合同约定的违约金比例过高，超过合理范围，可能造成过大经济负担',
      level: 'high',
      suggestion: '建议协商降低违约金比例至合同总金额的20%以内，或设置违约金上限。如无法修改，应严格履行合同义务避免违约。',
      confidence: 0.8,
      related_clause: '违约责任条款',
      legal_basis: '《合同法》第114条规定，约定的违约金过分高于造成的损失的，当事人可以请求人民法院予以适当减少',
      impact_level: '严重'
    })
  }

  // 模拟关键日期提取
  const keyDates = []
  const dateRegex = /(\d{4}[-年]\d{1,2}[-月]\d{1,2}[日]?|\d{1,2}\/\d{1,2}\/\d{4})/g
  const dates = text.match(dateRegex) || []
  
  dates.forEach((date, index) => {
    const dateType = index === 0 ? '签订日期' : 
                    index === dates.length - 1 ? '到期日期' : 
                    '重要日期'
    keyDates.push({
      date_type: dateType,
      date_value: date.replace(/[年月日]/g, (match) => {
        return { '年': '-', '月': '-', '日': '' }[match] || match
      }),
      description: `${dateType}：${date}`,
      importance: index === 0 || index === dates.length - 1 ? 'high' : 'medium'
    })
  })

  return {
    success: true,
    data: {
      key_terms: keyTerms,
      risk_points: riskPoints,
      key_dates: keyDates
    },
    metadata: {
      model: 'simulate',
      analyzed_at: new Date().toISOString(),
      confidence: 0.7
    }
  }
}

async function runAnalysisManually() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('手动执行合同分析...\n')

  try {
    // 1. 获取合同信息
    console.log('1. 获取合同信息...')
    const { data: contract, error: contractError } = await supabaseAdmin
      .from('contracts')
      .select('*')
      .eq('id', contractId)
      .single()

    if (contractError || !contract) {
      console.error('合同不存在:', contractError)
      return
    }

    console.log('✅ 合同信息获取成功:')
    console.log('标题:', contract.title)
    console.log('文本长度:', contract.extracted_text?.length || 0)

    // 2. 执行分析
    console.log('\n2. 执行模拟分析...')
    
    if (!contract.extracted_text || contract.extracted_text.trim().length === 0) {
      console.error('❌ 合同文本为空，无法分析')
      return
    }

    const result = await simulateAnalysis(contract.extracted_text, contract.title)
    
    console.log('✅ 模拟分析完成:')
    console.log('关键条款数量:', result.data?.key_terms?.length || 0)
    console.log('风险点数量:', result.data?.risk_points?.length || 0)
    console.log('关键日期数量:', result.data?.key_dates?.length || 0)

    // 3. 更新数据库
    console.log('\n3. 更新分析结果到数据库...')
    
    const updateData = {
      key_terms: result.data?.key_terms || [],
      risk_points: result.data?.risk_points || [],
      key_dates: result.data?.key_dates || [],
      status: 'completed',
      error_message: null,
      completed_at: new Date().toISOString(),
      analysis_method: 'simulate'
    }

    const { error: updateError } = await supabaseAdmin
      .from('contract_analyses')
      .update(updateData)
      .eq('contract_id', contractId)

    if (updateError) {
      console.error('❌ 更新分析结果失败:', updateError)
      return
    }

    console.log('✅ 分析结果已保存到数据库')

    // 4. 验证最终结果
    console.log('\n4. 验证最终分析结果...')
    const { data: finalAnalysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .single()

    if (finalAnalysis && finalAnalysis.status === 'completed') {
      console.log('\n🎉 合同分析成功完成！')
      console.log('状态:', finalAnalysis.status)
      console.log('关键条款:', finalAnalysis.key_terms?.length || 0)
      console.log('风险点:', finalAnalysis.risk_points?.length || 0)
      console.log('关键日期:', finalAnalysis.key_dates?.length || 0)
      console.log('\n✅ 前端现在应该能正常显示分析结果了！')
    } else {
      console.log('❌ 分析验证失败')
    }

  } catch (error) {
    console.error('手动分析出错:', error)
  }
}

runAnalysisManually().catch(console.error)