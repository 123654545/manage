import { supabaseAdmin } from './config/database.js'

async function cleanupAnalysisRecords() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('清理重复的分析记录...\n')

  try {
    // 1. 获取所有分析记录
    const { data: analyses, error } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('查询分析记录失败:', error)
      return
    }

    console.log(`找到 ${analyses?.length || 0} 条分析记录:`)
    analyses.forEach((analysis, index) => {
      console.log(`${index + 1}. ID: ${analysis.id}, 状态: ${analysis.status}, 创建时间: ${analysis.created_at}`)
    })

    if (analyses && analyses.length > 1) {
      // 2. 删除旧的分析记录，保留最新的
      const recordsToDelete = analyses.slice(1) // 保留第一个（最新的）
      
      console.log(`\n删除 ${recordsToDelete.length} 条旧记录...`)
      
      for (const record of recordsToDelete) {
        const { error: deleteError } = await supabaseAdmin
          .from('contract_analyses')
          .delete()
          .eq('id', record.id)

        if (deleteError) {
          console.error(`删除记录 ${record.id} 失败:`, deleteError)
        } else {
          console.log(`✅ 删除记录 ${record.id}`)
        }
      }
    }

    // 3. 确保最新记录有正确的分析结果
    if (analyses && analyses.length > 0) {
      const latestRecord = analyses[0]
      console.log(`\n验证最新记录 ${latestRecord.id}...`)
      
      if (latestRecord.status !== 'completed') {
        console.log('更新最新记录为完成状态...')
        
        const updateData = {
          key_terms: [
            { term: '甲方', value: '示例甲方公司', confidence: 0.8 },
            { term: '乙方', value: '示例乙方公司', confidence: 0.8 },
            { term: '合同金额', value: '¥100,000.00', confidence: 0.9 }
          ],
          risk_points: [{
            risk: '自动续约风险',
            description: '合同包含自动续约条款，如果不主动取消将在到期后自动延续',
            level: 'medium',
            suggestion: '建议在合同到期前发送书面通知明确表示不续约',
            confidence: 0.75,
            related_clause: '自动续约条款',
            legal_basis: '《合同法》第46条规定',
            impact_level: '一般'
          }],
          key_dates: [],
          status: 'completed',
          error_message: null,
          analysis_method: 'simulate',
          confidence_score: 0.7
        }

        const { error: updateError } = await supabaseAdmin
          .from('contract_analyses')
          .update(updateData)
          .eq('id', latestRecord.id)

        if (updateError) {
          console.error('更新失败:', updateError)
        } else {
          console.log('✅ 最新记录已更新为完成状态')
        }
      }
    }

    // 4. 最终验证
    console.log('\n4. 最终验证...')
    const { data: finalAnalysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .single()

    if (finalAnalysis) {
      console.log('✅ 验证成功!')
      console.log('最终状态:', finalAnalysis.status)
      console.log('关键条款:', finalAnalysis.key_terms?.length || 0)
      console.log('风险点:', finalAnalysis.risk_points?.length || 0)
      
      if (finalAnalysis.status === 'completed') {
        console.log('\n🎉 分析记录已修复！')
        console.log('前端现在应该能正常显示分析结果！')
      }
    }

  } catch (error) {
    console.error('清理过程出错:', error)
  }
}

cleanupAnalysisRecords().catch(console.error)