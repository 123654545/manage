/**
 * 数据一致性检查脚本
 * 检查contracts和contract_analyses表之间的数据一致性
 */

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

console.log('🔍 检查数据一致性...\n')

async function checkConsistency() {
  try {
    // 1. 获取所有合同
    const { data: contracts, error: contractsError } = await supabase
      .from('contracts')
      .select('id, title, analysis_status, extracted_text, created_at')
      .order('created_at', { ascending: false })

    if (contractsError) {
      console.error('❌ 获取合同失败:', contractsError.message)
      return
    }

    console.log(`📄 找到 ${contracts.length} 个合同`)

    // 2. 检查每个合同的分析记录
    for (const contract of contracts) {
      console.log(`\n🔍 检查合同: ${contract.title || contract.id}`)
      console.log(`   状态: ${contract.analysis_status}`)
      console.log(`   文本长度: ${contract.extracted_text?.length || 0}`)

      const { data: analyses, error: analysesError } = await supabase
        .from('contract_analyses')
        .select('*')
        .eq('contract_id', contract.id)
        .order('created_at', { ascending: false })

      if (analysesError) {
        console.error(`   ❌ 获取分析记录失败: ${analysesError.message}`)
        continue
      }

      if (!analyses || analyses.length === 0) {
        console.log('   ⚠️  无分析记录')
        continue
      }

      const latestAnalysis = analyses[0]
      console.log(`   📊 最新分析: ${latestAnalysis.status}`)
      console.log(`   📊 分析方法: ${latestAnalysis.analysis_method || 'unknown'}`)
      console.log(`   📊 置信度: ${latestAnalysis.confidence_score || 0}`)
      console.log(`   📊 风险数量: ${latestAnalysis.risk_points?.length || 0}`)
      console.log(`   📊 关键信息: ${latestAnalysis.key_terms?.length || 0}`)
      console.log(`   📊 关键日期: ${latestAnalysis.key_dates?.length || 0}`)

      // 3. 检查状态一致性
      const expectedStatus = latestAnalysis.status
      if (contract.analysis_status !== expectedStatus) {
        console.log(`   ⚠️  状态不一致: 合同表=${contract.analysis_status}, 分析表=${expectedStatus}`)
      }

      // 4. 检查数据完整性
      if (latestAnalysis.status === 'completed') {
        const hasData = latestAnalysis.key_terms?.length > 0 || 
                       latestAnalysis.risk_points?.length > 0 || 
                       latestAnalysis.key_dates?.length > 0
        
        if (!hasData) {
          console.log(`   ⚠️  状态为completed但无分析数据`)
        } else {
          console.log(`   ✅ 分析数据完整`)
        }
      }

      // 5. 检查前端显示所需字段
      const requiredFields = ['id', 'contract_id', 'status', 'created_at']
      const missingFields = requiredFields.filter(field => !latestAnalysis[field])
      
      if (missingFields.length > 0) {
        console.log(`   ⚠️  缺少必需字段: ${missingFields.join(', ')}`)
      } else {
        console.log(`   ✅ 必需字段完整`)
      }

      // 6. 如果有多个分析记录，显示最近的几个
      if (analyses.length > 1) {
        console.log(`   📝 共有 ${analyses.length} 条分析记录`)
        analyses.slice(0, 3).forEach((analysis, index) => {
          console.log(`      ${index + 1}. ${analysis.created_at} - ${analysis.status} (${analysis.analysis_method || 'unknown'})`)
        })
      }
    }

    // 7. 检查是否有孤立的分析记录
    console.log('\n🔍 检查孤立分析记录...')
    const { data: orphanedAnalyses, error: orphanedError } = await supabase
      .from('contract_analyses')
      .select('contract_id, id, status')
      .not('contract_id', 'in', `(${contracts.map(c => c.id).join(',')})`)

    if (orphanedError) {
      console.error('❌ 检查孤立记录失败:', orphanedError.message)
    } else if (orphanedAnalyses && orphanedAnalyses.length > 0) {
      console.log(`⚠️ 发现 ${orphanedAnalyses.length} 条孤立分析记录:`)
      orphanedAnalyses.forEach(analysis => {
        console.log(`   - ${analysis.id} (contract_id: ${analysis.contract_id}, status: ${analysis.status})`)
      })
    } else {
      console.log('✅ 无孤立分析记录')
    }

  } catch (error) {
    console.error('❌ 检查过程中出现异常:', error.message)
  }
}

async function fixInconsistencies() {
  console.log('\n🔧 修复数据不一致问题...')
  
  try {
    // 获取所有合同及其最新的分析记录
    const { data: contracts, error: contractsError } = await supabase
      .from('contracts')
      .select('id, analysis_status')
    
    if (contractsError) {
      console.error('❌ 获取合同失败:', contractsError.message)
      return
    }

    let fixedCount = 0
    
    for (const contract of contracts) {
      // 获取最新分析记录
      const { data: latestAnalysis, error: analysisError } = await supabase
        .from('contract_analyses')
        .select('status')
        .eq('contract_id', contract.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      
      if (analysisError) {
        console.error(`   ❌ 获取分析记录失败 ${contract.id}:`, analysisError.message)
        continue
      }
      
      if (latestAnalysis && contract.analysis_status !== latestAnalysis.status) {
        console.log(`🔧 修复合同 ${contract.id} 状态: ${contract.analysis_status} -> ${latestAnalysis.status}`)
        
        const { error: updateError } = await supabase
          .from('contracts')
          .update({ analysis_status: latestAnalysis.status })
          .eq('id', contract.id)
        
        if (updateError) {
          console.error(`   ❌ 更新失败: ${updateError.message}`)
        } else {
          fixedCount++
        }
      }
      
      // 如果没有分析记录但状态是pending，保持不变
      if (!latestAnalysis && contract.analysis_status === 'pending') {
        console.log(`✅ 合同 ${contract.id} 状态正常 (pending，无分析记录)`)
      }
      
      // 如果没有分析记录但状态不是pending，重置为pending
      if (!latestAnalysis && contract.analysis_status !== 'pending') {
        console.log(`🔧 重置合同 ${contract.id} 状态: ${contract.analysis_status} -> pending`)
        
        const { error: updateError } = await supabase
          .from('contracts')
          .update({ analysis_status: 'pending' })
          .eq('id', contract.id)
        
        if (updateError) {
          console.error(`   ❌ 重置失败: ${updateError.message}`)
        } else {
          fixedCount++
        }
      }
    }
    
    console.log(`\n✅ 修复完成，共修复 ${fixedCount} 个状态不一致问题`)
    
  } catch (error) {
    console.error('❌ 修复过程中出现异常:', error.message)
  }
}

// 运行检查
checkConsistency().then(() => {
  // 询问是否修复
  console.log('\n' + '='.repeat(50))
  console.log('🔧 是否自动修复状态不一致问题？')
  console.log('   (重新运行脚本并传入 "fix" 参数)')
  console.log('='.repeat(50))
})

// 如果命令行参数包含 "fix"，则执行修复
if (process.argv.includes('fix')) {
  fixInconsistencies()
}