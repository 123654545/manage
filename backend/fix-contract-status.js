import { supabaseAdmin } from './config/database.js';

const contractId = '0bb59b9c-ebb4-45e1-9e0c-7461630e2a42';

async function fixContractStatus() {
  console.log('开始修复合同状态...');
  
  try {
    // 更新合同的分析状态
    const { error: contractError } = await supabaseAdmin
      .from('contracts')
      .update({
        analysis_status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', contractId);

    if (contractError) {
      console.log('更新合同状态错误:', contractError);
      return;
    }

    console.log('✅ 合同状态已从 pending 更新为 completed');

    // 检查分析记录详情
    const { data: analysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (analysis) {
      console.log('分析记录详情:', {
        关键条款数量: analysis.key_terms?.length || 0,
        风险点数量: analysis.risk_points?.length || 0,
        关键日期数量: analysis.key_dates?.length || 0,
        分析方式: analysis.analysis_method || '未知'
      });
    }

    console.log('✅ 状态修复完成');

  } catch (error) {
    console.error('修复过程中出错:', error);
  }
}

fixContractStatus().catch(console.error);