import { supabaseAdmin } from './config/database.js';

const contractId = '0bb59b9c-ebb4-45e1-9e0c-7461630e2a42';

async function checkAnalysisStatus() {
  console.log('检查合同分析状态...');
  
  // 检查合同是否存在
  const { data: contract, error: contractError } = await supabaseAdmin
    .from('contracts')
    .select('id, title, extracted_text, analysis_status')
    .eq('id', contractId)
    .single();

  if (contractError) {
    console.log('合同查询错误:', contractError);
    return;
  }
  
  console.log('合同信息:', {
    id: contract.id,
    title: contract.title,
    textLength: contract.extracted_text?.length || 0,
    analysisStatus: contract.analysis_status
  });

  // 检查分析记录
  const { data: analysis, error: analysisError } = await supabaseAdmin
    .from('contract_analyses')
    .select('*')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (analysisError && analysisError.code !== 'PGRST116') {
    console.log('分析记录查询错误:', analysisError);
  } else if (analysis) {
    console.log('分析记录:', {
      id: analysis.id,
      status: analysis.status,
      errorMessage: analysis.error_message,
      createdAt: analysis.created_at,
      updatedAt: analysis.updated_at
    });
  } else {
    console.log('没有分析记录');
  }
}

checkAnalysisStatus().catch(console.error);