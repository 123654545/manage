import { supabaseAdmin } from './config/database.js';

async function fixRLSPolicy() {
  try {
    console.log('检查RLS策略...');
    
    // 尝试为用户表和管理员创建正确的RLS策略
    const policies = [
      // 允许用户查看自己的合同
      {
        name: 'Users can view own contracts',
        table: 'contracts',
        definition: `CREATE POLICY "Users can view own contracts" ON contracts
          FOR SELECT USING (auth.uid()::text = user_id);`
      },
      // 允许用户插入自己的合同
      {
        name: 'Users can insert own contracts', 
        table: 'contracts',
        definition: `CREATE POLICY "Users can insert own contracts" ON contracts
          FOR INSERT WITH CHECK (auth.uid()::text = user_id);`
      },
      // 允许用户更新自己的合同
      {
        name: 'Users can update own contracts',
        table: 'contracts', 
        definition: `CREATE POLICY "Users can update own contracts" ON contracts
          FOR UPDATE USING (auth.uid()::text = user_id);`
      },
      // 允许用户删除自己的合同
      {
        name: 'Users can delete own contracts',
        table: 'contracts',
        definition: `CREATE POLICY "Users can delete own contracts" ON contracts
          FOR DELETE USING (auth.uid()::text = user_id);`
      }
    ];
    
    console.log('需要在Supabase控制台手动执行以下SQL:');
    console.log('\n-- 首先禁用RLS，然后重新启用\nALTER TABLE contracts DISABLE ROW LEVEL SECURITY;');
    
    policies.forEach(policy => {
      console.log(`\n-- ${policy.name}\n${policy.definition}`);
    });
    
    console.log('\n-- 重新启用RLS\nALTER TABLE contracts ENABLE ROW LEVEL SECURITY;');
    
    // 临时测试：使用管理员权限绕过RLS
    console.log('\n临时测试：使用管理员权限插入数据...');
    
    const testData = {
      user_id: 'test-verification-2',
      file_name: 'rls-test.pdf', 
      file_url: './uploads/rls-test.pdf',
      title: 'RLS Test',
      file_type: 'pdf',
      file_size: 1024
    };
    
    const { data, error } = await supabaseAdmin
      .from('contracts')
      .insert(testData)
      .select()
      .maybeSingle();
    
    if (error) {
      console.log('❌ 使用管理员权限也失败:', error.message);
      
      if (error.message?.includes('extracted_text')) {
        console.log('📝 首要问题：缺少extracted_text字段');
        console.log('请先在Supabase控制台执行:');
        console.log('ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;');
      }
    } else {
      console.log('✅ 使用管理员权限成功');
      
      // 清理测试数据
      await supabaseAdmin
        .from('contracts')
        .delete()
        .eq('file_name', 'rls-test.pdf');
    }
    
  } catch (error) {
    console.error('RLS修复过程出错:', error);
  }
}

fixRLSPolicy();