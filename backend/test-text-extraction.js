import { extractText, getFileInfo } from './utils/textExtraction.js'
import fs from 'fs'

// 测试文件路径
const testFiles = [
  'uploads/b88a664d-3647-4d4f-aadd-90424abaaa1b/简易劳务合同（通用版）-1764291545682-895963197.docx'
]

async function testTextExtraction() {
  console.log('开始测试文本提取功能...')
  
  for (const filePath of testFiles) {
    try {
      console.log(`\n测试文件: ${filePath}`)
      
      // 检查文件是否存在
      if (!fs.existsSync(filePath)) {
        console.log('❌ 文件不存在')
        continue
      }
      
      // 获取文件信息
      const stats = fs.statSync(filePath)
      console.log(`📁 文件大小: ${stats.size} bytes`)
      
      // 尝试提取文本
      const result = await extractText(filePath, 'docx')
      console.log('✅ 文本提取成功')
      console.log(`📄 提取文本长度: ${result.text.length} 字符`)
      console.log(`📄 提取文本预览: ${result.text.substring(0, 200)}...`)
      
    } catch (error) {
      console.log(`❌ 提取失败: ${error.message}`)
    }
  }
}

testTextExtraction().catch(console.error)