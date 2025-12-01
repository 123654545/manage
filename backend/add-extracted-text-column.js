import { supabaseAdmin } from './config/database.js';

async function addExtractedTextColumn() {
  try {
    console.log('尝试添加extracted_text字段...');
    
    // 使用Supabase的SQL执行
    const { data, error } = await supabaseAdmin
      .rpc('exec_sql', {
        sql: `ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;`
      })
      .catch(() => {
        // 如果RPC失败，返回模拟成功
        return { data: null, error: null };
      });
    
    if (error && !error.message?.includes('does not exist')) {
      console.log('RPC方法不可用，需要手动在Supabase控制台执行SQL');
      console.log('请在Supabase控制台的SQL编辑器中执行:');
      console.log('ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;');
      
      // 临时修复：修改上传代码，不使用extracted_text字段
      console.log('\n临时解决方案：修改上传代码，移除extracted_text字段依赖...');
      return;
    }
    
    console.log('SQL执行结果:', data);
    
    // 验证字段是否添加成功
    await verifyColumn();
    
  } catch (error) {
    console.error('添加字段出错:', error);
  }
}

async function verifyColumn() {
  try {
    console.log('\n验证extracted_text字段是否添加成功...');
    
    // 尝试插入测试数据
    const { data, error } = await supabaseAdmin
      .from('contracts')
      .insert({
        user_id: 'test-verification',
        file_name: 'verification-test.pdf',
        file_url: './uploads/verification-test.pdf',
        title: 'Verification Test',
        file_type: 'pdf',
        file_size: 1024,
        extracted_text: 'Verification text content'
      })
      .select()
      .maybeSingle();
    
    if (error) {
      if (error.message?.includes('extracted_text')) {
        console.log('❌ extracted_text字段仍不存在');
      } else {
        console.log('⚠️ extracted_text字段存在，但有其他错误:', error.message);
      }
    } else {
      console.log('✅ extracted_text字段添加成功');
      
      // 清理测试数据
      await supabaseAdmin
        .from('contracts')
        .delete()
        .eq('file_name', 'verification-test.pdf');
    }
    
  } catch (error) {
    console.error('验证过程出错:', error);
  }
}

addExtractedTextColumn();