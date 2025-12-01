-- ===========================================
-- 快速修复智能合同管理系统RLS策略问题
-- ===========================================

-- 1. 首先检查当前RLS策略状态
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'contracts';

-- 2. 临时禁用RLS策略（用于开发和测试）
ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;

-- 3. 或者创建允许服务角色插入的策略（推荐）
-- 删除现有策略（如果有）
DROP POLICY IF EXISTS "allow_service_role_inserts" ON contracts;
DROP POLICY IF EXISTS "allow_admin_inserts" ON contracts;
DROP POLICY IF EXISTS "allow_temp_user_inserts" ON contracts;

-- 创建允许服务角色插入的策略
CREATE POLICY "allow_service_role_inserts" ON contracts
FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- 创建允许服务角色查询的策略
CREATE POLICY "allow_service_role_select" ON contracts
FOR SELECT USING (auth.role() = 'service_role');

-- 4. 确保contracts表包含所有必要字段
-- 检查表结构
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'contracts' 
ORDER BY ordinal_position;

-- 5. 如果缺少extracted_text字段，添加它
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS extracted_text TEXT;

-- 6. 验证修复结果
-- 检查RLS策略
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE tablename = 'contracts';

-- 测试插入（使用服务角色密钥）
-- INSERT INTO contracts (user_id, file_name, file_url, title, file_type, file_size, extracted_text)
-- VALUES ('temp-user', 'test.pdf', '/uploads/test.pdf', '测试合同', 'pdf', 1024, '测试文本内容');

-- ===========================================
-- 高级修复选项（如果需要）
-- ===========================================

-- 选项A: 完全禁用RLS（不推荐生产环境）
-- ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;

-- 选项B: 允许特定用户插入（如果使用用户认证）
-- CREATE POLICY "allow_authenticated_inserts" ON contracts
-- FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- 选项C: 允许匿名用户插入（开发环境）
-- CREATE POLICY "allow_anon_inserts" ON contracts
-- FOR INSERT WITH CHECK (true);

-- ===========================================
-- 验证脚本
-- ===========================================

-- 验证表结构
SELECT 
    c.column_name,
    c.data_type,
    c.is_nullable,
    CASE WHEN pk.column_name IS NOT NULL THEN 'YES' ELSE 'NO' END AS is_primary_key
FROM information_schema.columns c
LEFT JOIN (
    SELECT ku.column_name 
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage ku ON tc.constraint_name = ku.constraint_name
    WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_name = 'contracts'
) pk ON c.column_name = pk.column_name
WHERE c.table_name = 'contracts'
ORDER BY c.ordinal_position;

-- 验证RLS策略
SELECT 
    schemaname,
    tablename, 
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'contracts'
ORDER BY policyname;