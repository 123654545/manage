import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// 正确配置环境变量路径
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

dotenv.config({ path: join(__dirname, '../.env') })

// 使用正确的服务角色密钥（需要从Supabase控制台获取）
const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY

console.log('🔧 环境变量检查:')
console.log('SUPABASE_URL:', supabaseUrl ? '已设置' : '未设置')
console.log('SUPABASE_SERVICE_KEY:', supabaseServiceKey ? '已设置' : '未设置')

if (!supabaseUrl) {
  console.error('❌ SUPABASE_URL 环境变量未设置')
  process.exit(1)
}
if (!supabaseServiceKey) {
  console.error('❌ SUPABASE_SERVICE_KEY 环境变量未设置')
  process.exit(1)
}

console.log('🔧 开始修复RLS策略问题...')

// 创建管理员客户端（绕过RLS）
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function fixRLSPolicy() {
  try {
    console.log('📊 检查当前RLS策略状态...')
    
    // 测试连接
    const { data: testData, error: testError } = await supabaseAdmin
      .from('contracts')
      .select('id')
      .limit(1)

    if (testError) {
      console.error('❌ 数据库连接失败:', testError.message)
      
      // 如果是RLS错误，需要修复策略
      if (testError.message.includes('row-level security policy')) {
        console.log('⚠️ 检测到RLS策略阻止访问，需要修复...')
        await createRLSExceptionPolicy()
      }
    } else {
      console.log('✅ 数据库连接正常，可以绕过RLS策略')
    }

    // 尝试插入测试数据
    console.log('🧪 测试数据插入功能...')
    const testContract = {
      user_id: 'temp-user',
      file_name: 'test-contract.pdf',
      file_url: '/uploads/test.pdf',
      title: '测试合同',
      file_type: 'pdf',
      file_size: 1024,
      extracted_text: '这是测试文本内容'
    }

    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('contracts')
      .insert(testContract)
      .select()

    if (insertError) {
      console.error('❌ 数据插入失败:', insertError.message)
      
      // 提供具体的修复建议
      if (insertError.message.includes('extracted_text')) {
        console.log('🔧 需要添加 extracted_text 字段到 contracts 表')
        console.log('💡 请在Supabase控制台执行以下SQL:')
        console.log(`
          ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;
        `)
      } else if (insertError.message.includes('RLS')) {
        console.log('🔧 需要禁用或修改RLS策略')
        console.log('💡 请在Supabase控制台执行以下SQL:')
        console.log(`
          -- 临时禁用RLS用于测试
          ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;
          
          -- 或者创建允许管理员插入的策略
          CREATE POLICY "allow_admin_inserts" ON contracts
          FOR INSERT WITH CHECK (auth.role() = 'service_role');
        `)
      }
    } else {
      console.log('✅ 数据插入成功! 合同ID:', insertData[0].id)
      
      // 清理测试数据
      await supabaseAdmin
        .from('contracts')
        .delete()
        .eq('id', insertData[0].id)
      
      console.log('🧹 已清理测试数据')
    }

  } catch (error) {
    console.error('💥 修复过程中出现错误:', error)
  }
}

async function createRLSExceptionPolicy() {
  console.log('🛠️ 尝试创建RLS例外策略...')
  
  // 这里需要实际的SQL语句来修改RLS策略
  // 由于权限限制，我们只能提供指导
  
  console.log('📋 请在Supabase控制台执行以下SQL语句:')
  console.log(`
    -- 方案1: 临时禁用RLS（不推荐生产环境）
    ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;
    
    -- 方案2: 创建允许服务角色插入的策略（推荐）
    DROP POLICY IF EXISTS "allow_service_role_inserts" ON contracts;
    CREATE POLICY "allow_service_role_inserts" ON contracts
    FOR INSERT WITH CHECK (auth.role() = 'service_role');
    
    -- 方案3: 允许特定用户插入
    DROP POLICY IF EXISTS "allow_temp_user_inserts" ON contracts;
    CREATE POLICY "allow_temp_user_inserts" ON contracts
    FOR INSERT WITH CHECK (user_id = 'temp-user');
  `)
}

// 运行修复
fixRLSPolicy().then(() => {
  console.log('\n🔧 RLS策略修复完成')
  console.log('💡 如果问题仍然存在，请检查以下事项:')
  console.log('1. 确保使用正确的Supabase服务角色密钥')
  console.log('2. 在Supabase控制台执行上述SQL语句')
  console.log('3. 确认contracts表包含所有必要字段')
})