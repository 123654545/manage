# 智能合同管理系统 - RLS策略修复指南

## 问题描述

您的系统遇到了数据库RLS策略错误：
```
new row violates row-level security policy for table "contracts"
```

## 解决方案

### 方案1：快速修复（推荐）

1. **登录Supabase控制台**
   - 访问 https://supabase.com/dashboard
   - 选择您的项目
   - 进入 SQL Editor

2. **执行以下SQL语句**：
   ```sql
   -- 临时禁用RLS（开发和测试环境）
   ALTER TABLE contracts DISABLE ROW LEVEL SECURITY;
   
   -- 或者创建允许服务角色插入的策略（推荐）
   CREATE POLICY "allow_service_role_inserts" ON contracts
   FOR INSERT WITH CHECK (auth.role() = 'service_role');
   ```

### 方案2：完整修复

1. **在SQL Editor中执行完整修复脚本**：
   ```sql
   -- 完整修复脚本（包含在 fix-rls-quick.sql 文件中）
   -- 复制 fix-rls-quick.sql 文件内容到SQL Editor执行
   ```

## 验证修复

### 方法1：使用测试脚本
运行以下命令测试修复效果：
```bash
node test-complete-workflow.js
```

### 方法2：手动测试
1. 上传一个测试PDF文件
2. 检查是否显示"文件上传成功"而不是"临时存储"
3. 检查数据库错误信息是否消失

## 临时解决方案

如果暂时无法修复RLS策略，系统已经实现了智能容错：

- ✅ **文件上传功能正常** - 文件会被保存到本地临时目录
- ✅ **文本提取功能正常** - 可以提取PDF/DOCX文件内容
- ✅ **用户界面友好** - 显示清晰的错误信息和状态
- ❌ **数据库存储** - 暂时无法保存到数据库

## 后续步骤

1. **修复RLS策略后**：
   - 系统会自动检测到修复
   - 新上传的文件将直接保存到数据库
   - 临时文件可以手动迁移到数据库

2. **如果仍然有问题**：
   - 检查Supabase服务角色密钥是否正确配置
   - 确认contracts表包含所有必要字段
   - 联系系统管理员获取进一步帮助

## 重要提示

- ⚠️ **生产环境**：建议使用方案2（创建RLS策略）而不是完全禁用RLS
- 🔧 **开发环境**：可以使用方案1快速测试
- 📊 **监控**：修复后建议监控数据库操作日志

## 联系方式

如遇问题，请提供以下信息：
- 错误消息完整内容
- Supabase项目ID
- 执行的SQL语句
- 系统日志截图