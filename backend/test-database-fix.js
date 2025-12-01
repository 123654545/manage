import { supabaseAdmin } from './config/database.js';

async function testDatabaseFix() {
  console.log('🔗 测试数据库修复结果...');
  
  try {
    // 测试数据库连接
    const { data, error } = await supabaseAdmin
      .from('contracts')
      .select('id')
      .limit(1);

    if (error) {
      console.log('❌ 数据库连接失败:', error.message);
      return false;
    }

    console.log('✅ 数据库连接正常');
    
    // 测试插入权限（包含必需的parties字段）
    console.log('🔍 测试包含parties字段的插入权限...');
    
    const testData = {
      user_id: 'test-service-role-verify',
      file_name: 'test-database-fix.pdf',
      file_url: '/uploads/test.pdf',
      title: '测试数据库修复',
      parties: '测试甲方 - 测试乙方', // 必需的parties字段
      file_type: 'pdf',
      file_size: 1024,
      extracted_text: '测试文本内容'
    };

    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('contracts')
      .insert(testData)
      .select()
      .single();

    if (insertError) {
      console.log('❌ 插入测试失败:', insertError.message);
      
      if (insertError.message.includes('parties')) {
        console.log('💡 parties字段问题仍然存在，需要进一步修复');
      }
      
      return false;
    }

    console.log('✅ 数据库插入成功！合同ID:', insertData.id);
    
    // 验证数据是否包含parties字段
    console.log('🔍 验证插入的数据...');
    const { data: verifyData, error: verifyError } = await supabaseAdmin
      .from('contracts')
      .select('id, title, parties, file_name, file_type')
      .eq('id', insertData.id)
      .single();

    if (verifyError) {
      console.log('❌ 数据验证失败:', verifyError.message);
      return false;
    }

    console.log('✅ 数据验证成功:', {
      id: verifyData.id,
      title: verifyData.title,
      parties: verifyData.parties,
      file_name: verifyData.file_name
    });

    // 清理测试数据
    await supabaseAdmin
      .from('contracts')
      .delete()
      .eq('id', insertData.id);
    
    console.log('🧹 测试数据已清理');
    return true;
    
  } catch (error) {
    console.log('❌ 测试异常:', error.message);
    return false;
  }
}

testDatabaseFix().then(success => {
  console.log(success ? '🎉 数据库修复成功！合同可以正确保存到数据库' : '⚠️ 需要进一步修复');
  process.exit(success ? 0 : 1);
});