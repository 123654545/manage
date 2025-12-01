import dotenv from 'dotenv';
import { supabaseAdmin } from './backend/config/database.js';

// 加载环境变量
dotenv.config({ path: './backend/.env' });

async function testConnection() {
  console.log('🔗 测试数据库连接和服务角色密钥...');
  
  try {
    // 测试基本连接
    const { data, error } = await supabaseAdmin
      .from('contracts')
      .select('id')
      .limit(1);

    if (error) {
      console.log('❌ 数据库连接失败:', error.message);
      
      if (error.message.includes('RLS') || error.message.includes('row-level security')) {
        console.log('💡 RLS策略仍然阻止访问，需要运行修复脚本');
        return false;
      }
      
      return false;
    }

    console.log('✅ 数据库连接正常');
    
    // 测试插入权限（验证RLS是否绕过）
    console.log('🔍 测试插入权限（验证RLS绕过）...');
    
    const testData = {
      user_id: 'test-service-role',
      file_name: 'test-rls-bypass.pdf',
      file_url: '/uploads/test.pdf',
      title: '测试RLS绕过',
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
      
      if (insertError.message.includes('extracted_text')) {
        console.log('💡 需要添加 extracted_text 字段到数据库表');
      }
      
      return false;
    }

    console.log('✅ RLS绕过成功！服务角色密钥正常工作');
    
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

testConnection().then(success => {
  console.log(success ? '🎉 服务角色密钥配置成功！' : '⚠️ 需要进一步修复');
  process.exit(success ? 0 : 1);
});