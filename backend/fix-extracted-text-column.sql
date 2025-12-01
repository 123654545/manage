-- 为contracts表添加extracted_text字段
ALTER TABLE contracts 
ADD COLUMN IF NOT EXISTS extracted_text TEXT;

-- 更新现有记录，设置默认值
UPDATE contracts 
SET extracted_text = '' 
WHERE extracted_text IS NULL;

-- 验证字段是否添加成功
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'contracts' 
  AND column_name = 'extracted_text';