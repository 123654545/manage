import { supabaseAdmin } from './config/database.js'
import { extractText } from './utils/textExtraction.js'
import fs from 'fs'

async function fixExtractedText() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log(`开始修复合同 ${contractId} 的提取文本...`)
  
  // 获取合同信息
  const { data: contract, error } = await supabaseAdmin
    .from('contracts')
    .select('*')
    .eq('id', contractId)
    .single()

  if (error) {
    console.error('获取合同信息失败:', error)
    return
  }

  console.log('合同信息:', {
    id: contract.id,
    title: contract.title,
    file_url: contract.file_url,
    file_type: contract.file_type,
    extracted_text: contract.extracted_text
  })

  // 检查文件是否存在
  if (!fs.existsSync(contract.file_url)) {
    console.error('合同文件不存在:', contract.file_url)
    return
  }

  console.log('文件存在，开始提取文本...')

  try {
    // 尝试提取文本
    const extraction = await extractText(contract.file_url, contract.file_type)
    console.log('文本提取成功，长度:', extraction.text.length)

    // 更新数据库
    const { error: updateError } = await supabaseAdmin
      .from('contracts')
      .update({
        extracted_text: extraction.text,
        analysis_status: 'pending',
        updated_at: new Date().toISOString()
      })
      .eq('id', contractId)

    if (updateError) {
      console.error('更新数据库失败:', updateError)
    } else {
      console.log('✅ 合同文本提取和更新成功！')
      console.log('提取的文本长度:', extraction.text.length)
    }

  } catch (extractionError) {
    console.error('文本提取失败:', extractionError.message)
    
    // 如果提取失败，使用模拟文本
    const mockText = `这是一份${contract.title}的模拟文本。由于文件格式或提取工具问题，无法从原始文件中提取文本内容。请检查文件格式或重新上传文件。`
    
    const { error: updateError } = await supabaseAdmin
      .from('contracts')
      .update({
        extracted_text: mockText,
        analysis_status: 'pending',
        updated_at: new Date().toISOString()
      })
      .eq('id', contractId)

    if (updateError) {
      console.error('更新模拟文本失败:', updateError)
    } else {
      console.log('✅ 已使用模拟文本修复合同')
    }
  }
}

fixExtractedText().catch(console.error)