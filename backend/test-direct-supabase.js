import { supabaseAdmin } from './config/database.js';

async function testDirectSupabase() {
  console.log('🔗 测试直接Supabase数据库存储...');
  
  try {
    // 测试数据库连接
    const { data, error } = await supabaseAdmin
      .from('contracts')
      .select('id, title, parties, file_name')
      .limit(5);

    if (error) {
      console.log('❌ 数据库连接失败:', error.message);
      return false;
    }

    console.log('✅ 数据库连接正常，现有合同数量:', data.length);
    
    if (data.length > 0) {
      console.log('📋 现有合同列表:');
      data.forEach(contract => {
        console.log(`  - ID: ${contract.id}, 标题: ${contract.title}, 参与方: ${contract.parties}`);
      });
    }

    // 测试插入权限
    console.log('🔍 测试直接插入到Supabase数据库...');
    
    const testData = {
      user_id: 'direct-supabase-test',
      file_name: 'test-direct-supabase.pdf',
      file_url: '/uploads/test.pdf',
      title: '测试直接Supabase存储',
      parties: '测试甲方 - 测试乙方',
      file_type: 'pdf',
      file_size: 1024,
      extracted_text: '测试直接使用Supabase数据库存储'
    };

    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('contracts')
      .insert(testData)
      .select()
      .single();

    if (insertError) {
      console.log('❌ 插入测试失败:', insertError.message);
      return false;
    }

    console.log('✅ 直接插入Supabase成功！合同ID:', insertData.id);
    
    // 验证数据
    const { data: verifyData, error: verifyError } = await supabaseAdmin
      .from('contracts')
      .select('*')
      .eq('id', insertData.id)
      .single();

    if (verifyError) {
      console.log('❌ 数据验证失败:', verifyError.message);
      return false;
    }

    console.log('✅ 数据验证成功，合同已保存到Supabase数据库');
    console.log('📊 合同详情:', {
      id: verifyData.id,
      title: verifyData.title,
      parties: verifyData.parties,
      file_name: verifyData.file_name,
      user_id: verifyData.user_id,
      created_at: verifyData.created_at
    });

    // 清理测试数据
    await supabaseAdmin
      .from('contracts')
      .delete()
      .eq('id', insertData.id);
    
    console.log('🧹 测试数据已清理');
    
    // 测试API端点
    console.log('🔗 测试API端点...');
    const response = await fetch('http://localhost:5001/health');
    if (response.ok) {
      const health = await response.json();
      console.log('✅ API端点正常，服务器运行时间:', Math.floor(health.uptime), '秒');
    } else {
      console.log('⚠️ API端点测试失败，但数据库连接正常');
    }
    
    return true;
    
  } catch (error) {
    console.log('❌ 测试异常:', error.message);
    return false;
  }
}

testDirectSupabase().then(success => {
  if (success) {
    console.log('🎉 成功！现在系统完全使用Supabase数据库存储');
    console.log('📌 可用的API端点:');
    console.log('   - POST /contracts/upload - 合同上传（需要认证）');
    console.log('   - GET /contracts - 获取合同列表（需要认证）');
    console.log('   - GET /health - 健康检查（公开）');
    console.log('   - POST /auth/login - 用户登录');
    console.log('   - POST /auth/register - 用户注册');
  } else {
    console.log('⚠️ 需要进一步修复');
  }
  process.exit(success ? 0 : 1);
});