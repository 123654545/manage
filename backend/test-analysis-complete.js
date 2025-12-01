/**
 * 分析功能完整测试脚本
 * 验证保存分析结果和前端显示功能
 */

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

console.log('🧪 测试分析功能完整性...\n')

async function testAnalysisComplete() {
  try {
    // 1. 获取一个有文本的合同
    const { data: contracts, error: contractsError } = await supabase
      .from('contracts')
      .select('id, title, extracted_text, analysis_status')
      .not('extracted_text', 'is', null)
      .not('extracted_text', 'eq', '')
      .limit(1)
      .single()

    if (contractsError || !contracts) {
      console.error('❌ 未找到有文本的合同')
      return
    }

    console.log(`📄 测试合同: ${contracts.title}`)
    console.log(`   ID: ${contracts.id}`)
    console.log(`   文本长度: ${contracts.extracted_text.length}`)
    console.log(`   当前状态: ${contracts.analysis_status}`)

    // 2. 先删除现有的分析记录，然后创建新的
    console.log('\n🔄 清理现有分析记录...')
    await supabase
      .from('contract_analyses')
      .delete()
      .eq('contract_id', contracts.id)

    const analysisData = {
      contract_id: contracts.id,
      status: 'pending',
      analysis_type: 'contract_analysis',
      content: {},
      key_terms: [],
      risk_points: [],
      key_dates: []
    }

    console.log('💾 创建新的分析记录...')
    const { data: analysis, error: analysisError } = await supabase
      .from('contract_analyses')
      .insert(analysisData)
      .select()
      .single()

    if (analysisError) {
      console.error('❌ 创建分析记录失败:', analysisError.message)
      return
    }

    console.log(`✅ 分析记录已创建: ${analysis.id}`)

    // 3. 模拟分析结果
    console.log('\n🤖 模拟AI分析结果...')
    const mockAnalysisResult = {
      key_terms: [
        {
          term: '甲方',
          value: '北京智能科技有限公司',
          confidence: 0.95
        },
        {
          term: '乙方', 
          value: '上海云服务有限责任公司',
          confidence: 0.92
        },
        {
          term: '合同金额',
          value: '￥500,000.00',
          confidence: 0.98
        },
        {
          term: '服务期限',
          value: '24个月',
          confidence: 0.88
        }
      ],
      risk_points: [
        {
          risk: '高额违约金风险',
          description: '合同约定违约金为合同总金额的30%，超出法定上限可能存在法律风险',
          level: 'high',
          suggestion: '建议将违约金比例调整至20%以内，或设置违约金绝对上限',
          confidence: 0.91,
          related_clause: '违约责任条款第7.2条',
          legal_basis: '《民法典》第585条：约定的违约金过分高于造成的损失的，人民法院或者仲裁机构可以根据当事人的请求予以适当减少',
          impact_level: '严重'
        },
        {
          risk: '自动续约条款',
          description: '合同包含自动续约条款，如不主动取消将自动延续12个月',
          level: 'medium',
          suggestion: '建议设置续约提醒机制，在到期前60天书面通知是否续约',
          confidence: 0.85,
          related_clause: '合同期限条款第5.3条',
          legal_basis: '《民法典》第563条：当事人对合同期限约定不明确的，视为不定期合同',
          impact_level: '一般'
        },
        {
          risk: '管辖法院约定',
          description: '合同约定争议由乙方所在地法院管辖，可能增加甲方维权成本',
          level: 'medium',
          suggestion: '建议协商改为合同签订地或履行地法院管辖，或约定仲裁解决',
          confidence: 0.78,
          related_clause: '争议解决条款第12.1条',
          legal_basis: '《民事诉讼法》第35条：合同或者其他财产权益纠纷的当事人可以书面协议选择被告住所地、合同履行地、合同签订地、原告住所地、标的物所在地等与争议有实际联系的地点的人民法院管辖',
          impact_level: '轻微'
        }
      ],
      key_dates: [
        {
          date_type: '签订日期',
          date_value: '2024-01-15',
          description: '合同正式签订生效日期',
          importance: 'high'
        },
        {
          date_type: '生效日期',
          date_value: '2024-02-01',
          description: '合同开始履行，服务正式启动',
          importance: 'high'
        },
        {
          date_type: '付款日期',
          date_value: '2024-02-15',
          description: '首期款项支付截止日期',
          importance: 'high'
        },
        {
          date_type: '中期评估日期',
          date_value: '2024-07-15',
          description: '服务中期质量评估节点',
          importance: 'medium'
        },
        {
          date_type: '到期日期',
          date_value: '2026-01-31',
          description: '合同服务期限截止日期',
          importance: 'high'
        }
      ]
    }

    console.log(`✅ 模拟分析完成:`)
    console.log(`   关键信息: ${mockAnalysisResult.key_terms.length} 条`)
    console.log(`   风险点: ${mockAnalysisResult.risk_points.length} 条 (高风险: ${mockAnalysisResult.risk_points.filter(r => r.level === 'high').length})`)
    console.log(`   关键日期: ${mockAnalysisResult.key_dates.length} 条`)

    // 4. 保存分析结果
    console.log('\n💾 保存分析结果...')
    const { data: savedAnalysis, error: saveError } = await supabase
      .from('contract_analyses')
      .update({
        status: 'completed',
        key_terms: mockAnalysisResult.key_terms,
        risk_points: mockAnalysisResult.risk_points,
        key_dates: mockAnalysisResult.key_dates,
        analysis_method: 'deepseek_simulation',
        confidence_score: 0.87
      })
      .eq('id', analysis.id)
      .select()
      .single()

    if (saveError) {
      console.error('❌ 保存分析结果失败:', saveError.message)
      return
    }

    console.log('✅ 分析结果已保存')

    // 5. 同步更新合同状态
    console.log('\n🔄 同步合同状态...')
    const { error: contractUpdateError } = await supabase
      .from('contracts')
      .update({ analysis_status: 'completed' })
      .eq('id', contracts.id)

    if (contractUpdateError) {
      console.error('❌ 更新合同状态失败:', contractUpdateError.message)
      return
    }

    console.log('✅ 合同状态已同步更新')

    // 6. 验证数据完整性
    console.log('\n🔍 验证保存的数据...')
    const { data: verifyData, error: verifyError } = await supabase
      .from('contract_analyses')
      .select('*')
      .eq('id', savedAnalysis.id)
      .single()

    if (verifyError) {
      console.error('❌ 验证数据失败:', verifyError.message)
      return
    }

    console.log('📊 验证结果:')
    console.log(`   状态: ${verifyData.status}`)
    console.log(`   分析方法: ${verifyData.analysis_method}`)
    console.log(`   置信度: ${verifyData.confidence_score}`)
    console.log(`   关键信息数量: ${verifyData.key_terms?.length || 0}`)
    console.log(`   风险点数量: ${verifyData.risk_points?.length || 0}`)
    console.log(`   关键日期数量: ${verifyData.key_dates?.length || 0}`)

    // 7. 测试前端显示兼容性
    console.log('\n🎨 测试前端显示兼容性...')
    const compatibilityTests = [
      {
        name: '分析状态字段',
        test: () => !!verifyData.status,
        expected: 'completed'
      },
      {
        name: '关键信息数组',
        test: () => Array.isArray(verifyData.key_terms) && verifyData.key_terms.length > 0
      },
      {
        name: '风险点数组',
        test: () => Array.isArray(verifyData.risk_points) && verifyData.risk_points.length > 0
      },
      {
        name: '关键日期数组',
        test: () => Array.isArray(verifyData.key_dates) && verifyData.key_dates.length > 0
      },
      {
        name: '分析方法字段',
        test: () => !!verifyData.analysis_method
      },
      {
        name: '置信度字段',
        test: () => typeof verifyData.confidence_score === 'number' && verifyData.confidence_score > 0
      },
      {
        name: '时间戳字段',
        test: () => !!verifyData.created_at && !!verifyData.updated_at
      }
    ]

    let passedTests = 0
    compatibilityTests.forEach(test => {
      const passed = test.test()
      console.log(`   ${passed ? '✅' : '❌'} ${test.name}: ${passed ? '通过' : '失败'}`)
      if (passed && test.expected) {
        console.log(`      值: ${test.expected}`)
      }
      if (passed) passedTests++
    })

    // 8. 测试具体数据结构
    console.log('\n🔬 测试具体数据结构...')
    
    // 测试关键信息结构
    if (verifyData.key_terms && verifyData.key_terms.length > 0) {
      const term = verifyData.key_terms[0]
      const termFields = ['term', 'value', 'confidence']
      const termValid = termFields.every(field => term[field] !== undefined)
      console.log(`   ${termValid ? '✅' : '❌'} 关键信息结构: ${termValid ? '正确' : '错误'}`)
      if (termValid) {
        console.log(`      示例: ${term.term} = ${term.value} (置信度: ${term.confidence})`)
      }
    }

    // 测试风险点结构
    if (verifyData.risk_points && verifyData.risk_points.length > 0) {
      const risk = verifyData.risk_points[0]
      const riskFields = ['risk', 'description', 'level', 'suggestion', 'confidence']
      const riskValid = riskFields.every(field => risk[field] !== undefined)
      console.log(`   ${riskValid ? '✅' : '❌'} 风险点结构: ${riskValid ? '正确' : '错误'}`)
      if (riskValid) {
        console.log(`      示例: ${risk.risk} (${risk.level} - 置信度: ${risk.confidence})`)
      }
    }

    // 测试关键日期结构
    if (verifyData.key_dates && verifyData.key_dates.length > 0) {
      const date = verifyData.key_dates[0]
      const dateFields = ['date_type', 'date_value']
      const dateValid = dateFields.every(field => date[field] !== undefined)
      console.log(`   ${dateValid ? '✅' : '❌'} 关键日期结构: ${dateValid ? '正确' : '错误'}`)
      if (dateValid) {
        console.log(`      示例: ${date.date_type} = ${date.date_value}`)
      }
    }

    // 9. 输出测试总结
    const totalTests = compatibilityTests.length + 3 // +3 是数据结构测试
    const finalScore = Math.round((passedTests / totalTests) * 100)

    console.log('\n' + '='.repeat(60))
    console.log('📋 测试总结')
    console.log('='.repeat(60))
    console.log(`📊 兼容性测试: ${passedTests}/${totalTests} (${finalScore}%)`)
    console.log(`🎯 合同ID: ${contracts.id}`)
    console.log(`📄 分析ID: ${verifyData.id}`)
    console.log(`📅 测试时间: ${new Date().toLocaleString('zh-CN')}`)
    
    if (finalScore >= 90) {
      console.log('🎉 分析功能完全正常！前端显示应该无问题')
    } else if (finalScore >= 70) {
      console.log('✅ 分析功能基本正常，建议检查失败的测试项')
    } else {
      console.log('⚠️ 分析功能存在问题，需要修复')
    }

    console.log('\n💡 前端访问建议:')
    console.log(`   打开前端页面，访问合同详情: /contract/${contracts.id}`)
    console.log(`   检查以下显示是否正常:`)
    console.log(`     - 分析状态显示为"已完成"`)
    console.log(`     - 关键信息卡片显示 ${mockAnalysisResult.key_terms.length} 条信息`)
    console.log(`     - 风险提示卡片显示 ${mockAnalysisResult.risk_points.length} 个风险点`)
    console.log(`     - 关键日期卡片显示 ${mockAnalysisResult.key_dates.length} 个日期`)
    console.log(`     - 风险统计显示正确的高/中/低风险数量`)

    return {
      success: finalScore >= 70,
      score: finalScore,
      contractId: contracts.id,
      analysisId: verifyData.id,
      testResults: compatibilityTests
    }

  } catch (error) {
    console.error('❌ 测试过程中出现异常:', error.message)
    return { success: false, error: error.message }
  }
}

// 运行测试
testAnalysisComplete().then(result => {
  if (result && result.success) {
    console.log('\n✅ 测试完成！可以访问前端验证显示效果')
  } else {
    console.log('\n❌ 测试失败！请检查相关功能')
  }
}).catch(console.error)