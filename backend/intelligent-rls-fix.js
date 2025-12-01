import { supabaseAdmin } from './config/database.js';

/**
 * 智能RLS策略和数据库修复工具
 * 自动检测并修复数据库表结构、RLS策略等问题
 */
class IntelligentRLSFixer {
  constructor() {
    this.supabase = supabaseAdmin;
  }

  /**
   * 检查并修复数据库表结构
   */
  async fixTableStructure() {
    console.log('🔄 检查数据库表结构...');
    
    try {
      // 检查contracts表是否存在extracted_text字段
      const { data: tableInfo, error: tableError } = await this.supabase
        .from('information_schema.columns')
        .select('column_name, data_type')
        .eq('table_name', 'contracts')
        .eq('table_schema', 'public');

      if (tableError) {
        console.log('❌ 无法获取表结构信息:', tableError.message);
        return false;
      }

      const hasExtractedText = tableInfo.some(col => col.column_name === 'extracted_text');
      
      if (!hasExtractedText) {
        console.log('📝 检测到缺少extracted_text字段，正在添加...');
        
        // 使用SQL直接添加字段
        const { error: alterError } = await this.supabase
          .rpc('exec_sql', { 
            sql: 'ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;'
          });

        if (alterError) {
          console.log('⚠️ 无法直接添加字段，需要手动执行SQL:');
          console.log('ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;');
          return false;
        }
        
        console.log('✅ extracted_text字段添加成功');
      } else {
        console.log('✅ extracted_text字段已存在');
      }

      return true;
    } catch (error) {
      console.error('表结构修复失败:', error);
      return false;
    }
  }

  /**
   * 修复RLS策略
   */
  async fixRLSPolicies() {
    console.log('🔄 检查RLS策略...');
    
    try {
      // 检查当前RLS策略
      const { data: policies, error: policiesError } = await this.supabase
        .from('information_schema.table_privileges')
        .select('*')
        .eq('table_name', 'contracts');

      if (policiesError) {
        console.log('❌ 无法获取RLS策略信息');
        return false;
      }

      // 尝试禁用RLS进行测试
      console.log('🔧 尝试临时禁用RLS进行测试...');
      
      const { error: disableError } = await this.supabase
        .rpc('exec_sql', { 
          sql: 'ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;'
        });

      if (disableError) {
        console.log('⚠️ 无法禁用RLS，需要手动配置:');
        this.printManualRLSFix();
        return false;
      }

      // 测试数据插入
      console.log('🧪 测试数据插入...');
      const testData = {
        user_id: 'test-' + Date.now(),
        file_name: 'test-file.pdf',
        file_url: '/uploads/test.pdf',
        title: 'Test File',
        file_type: 'pdf',
        file_size: 1024,
        extracted_text: 'Test content'
      };

      const { data: insertedData, error: insertError } = await this.supabase
        .from('contracts')
        .insert(testData)
        .select()
        .single();

      if (insertError) {
        console.log('❌ 数据插入失败:', insertError.message);
        
        // 重新启用RLS
        await this.supabase.rpc('exec_sql', { 
          sql: 'ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;'
        });
        
        return false;
      }

      console.log('✅ 数据插入成功，ID:', insertedData.id);

      // 清理测试数据
      await this.supabase
        .from('contracts')
        .delete()
        .eq('id', insertedData.id);

      // 重新启用RLS并创建正确的策略
      console.log('🔧 创建正确的RLS策略...');
      
      const rlsSql = `
        -- 重新启用RLS
        ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
        
        -- 删除现有策略
        DROP POLICY IF EXISTS "Users can view own contracts" ON contracts;
        DROP POLICY IF EXISTS "Users can insert own contracts" ON contracts;
        DROP POLICY IF EXISTS "Users can update own contracts" ON contracts;
        DROP POLICY IF EXISTS "Users can delete own contracts" ON contracts;
        DROP POLICY IF EXISTS "Service role bypass" ON contracts;
        
        -- 创建新策略
        CREATE POLICY "Users can view own contracts" ON contracts
          FOR SELECT USING (auth.uid()::text = user_id);
        
        CREATE POLICY "Users can insert own contracts" ON contracts
          FOR INSERT WITH CHECK (auth.uid()::text = user_id);
        
        CREATE POLICY "Users can update own contracts" ON contracts
          FOR UPDATE USING (auth.uid()::text = user_id);
        
        CREATE POLICY "Users can delete own contracts" ON contracts
          FOR DELETE USING (auth.uid()::text = user_id);
        
        -- 允许服务角色绕过RLS
        CREATE POLICY "Service role bypass" ON contracts
          FOR ALL USING (
            current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
          );
      `;

      const { error: rlsError } = await this.supabase
        .rpc('exec_sql', { sql: rlsSql });

      if (rlsError) {
        console.log('⚠️ RLS策略创建失败，需要手动配置:');
        this.printManualRLSFix();
        return false;
      }

      console.log('✅ RLS策略修复成功');
      return true;

    } catch (error) {
      console.error('RLS策略修复失败:', error);
      return false;
    }
  }

  /**
   * 打印手动修复指南
   */
  printManualRLSFix() {
    console.log('\n📋 手动修复指南:');
    console.log('1. 登录Supabase控制台');
    console.log('2. 进入SQL编辑器');
    console.log('3. 执行以下SQL语句:');
    console.log('\n-- 添加extracted_text字段');
    console.log('ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;');
    console.log('\n-- 修复RLS策略');
    console.log('ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;');
    console.log('\n-- 删除现有策略');
    console.log(`DROP POLICY IF EXISTS "Users can view own contracts" ON contracts;
DROP POLICY IF EXISTS "Users can insert own contracts" ON contracts;
DROP POLICY IF EXISTS "Users can update own contracts" ON contracts;
DROP POLICY IF EXISTS "Users can delete own contracts" ON contracts;
DROP POLICY IF EXISTS "Service role bypass" ON contracts;`);
    console.log('\n-- 创建新策略');
    console.log(`CREATE POLICY "Users can view own contracts" ON contracts
  FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own contracts" ON contracts
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own contracts" ON contracts
  FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own contracts" ON contracts
  FOR DELETE USING (auth.uid()::text = user_id);

CREATE POLICY "Service role bypass" ON contracts
  FOR ALL USING (
    current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
  );`);
    console.log('\n-- 重新启用RLS');
    console.log('ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;');
  }

  /**
   * 执行完整的修复流程
   */
  async runFullFix() {
    console.log('🚀 开始智能数据库修复...\n');
    
    // 1. 修复表结构
    const tableFixed = await this.fixTableStructure();
    if (!tableFixed) {
      console.log('❌ 表结构修复失败');
      return false;
    }

    // 2. 修复RLS策略
    const rlsFixed = await this.fixRLSPolicies();
    if (!rlsFixed) {
      console.log('❌ RLS策略修复失败');
      return false;
    }

    console.log('\n🎉 数据库修复完成！');
    console.log('✅ 表结构已修复');
    console.log('✅ RLS策略已配置');
    console.log('✅ 现在可以正常上传合同了');
    
    return true;
  }
}

// 执行修复
async function main() {
  const fixer = new IntelligentRLSFixer();
  await fixer.runFullFix();
}

// 如果直接运行此文件
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export default IntelligentRLSFixer;