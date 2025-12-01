import { supabaseAdmin } from './config/database.js';

async function checkAdminPermissions() {
  try {
    console.log('检查管理员客户端配置...');
    
    // 检查当前客户端配置
    console.log('Supabase URL:', process.env.SUPABASE_URL);
    console.log('Using Service Key:', !!process.env.SUPABASE_SERVICE_KEY);
    
    // 检查是否真的是管理员权限
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser();
    if (authError) {
      console.log('⚠️ 管理员客户端未认证:', authError.message);
    } else {
      console.log('✅ 管理员客户端已认证:', authData.user?.id);
    }
    
    // 测试绕过RLS - 使用系统管理员语法
    console.log('\n尝试使用service_role绕过RLS...');
    
    // 直接修改系统表或使用特殊方法
    const { data, error } = await supabaseAdmin
      .from('contracts')
      .select('count', { count: 'exact', head: true })
      .maybeSingle();
    
    if (error) {
      console.log('❌ 无法查询contracts表:', error.message);
      
      if (error.message?.includes('permission denied')) {
        console.log('🔧 需要更高权限的服务角色密钥');
      }
    } else {
      console.log('✅ 可以查询contracts表，记录数:', data?.count || 0);
    }
    
    // 检查表结构
    console.log('\n检查contracts表结构...');
    const { data: tableInfo, error: tableError } = await supabaseAdmin
      .from('contracts')
      .select('*')
      .limit(1)
      .maybeSingle();
      
    if (tableError) {
      if (tableError.message?.includes('permission denied')) {
        console.log('❌ 权限被拒绝，需要配置正确的服务角色密钥');
      } else if (tableError.message?.includes('column')) {
        console.log('⚠️ 字段问题:', tableError.message);
      } else {
        console.log('❌ 其他表错误:', tableError.message);
      }
    } else {
      console.log('✅ 表访问正常');
    }
    
  } catch (error) {
    console.error('检查权限出错:', error);
  }
}

checkAdminPermissions();