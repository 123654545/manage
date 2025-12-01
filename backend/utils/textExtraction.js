import pdf from 'pdf-parse'
import mammoth from 'mammoth'
import fs from 'fs'
import path from 'path'

/**
 * 检查文件是否存在
 */
const checkFileExists = (filePath) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`文件不存在: ${filePath}`)
  }
  
  const stats = fs.statSync(filePath)
  if (stats.size === 0) {
    throw new Error(`文件为空: ${filePath}`)
  }
  
  return true
}

/**
 * 从 PDF 文件提取文本
 */
export const extractFromPDF = async (filePath) => {
  try {
    // 检查文件是否存在
    checkFileExists(filePath)
    
    const dataBuffer = fs.readFileSync(filePath)
    const data = await pdf(dataBuffer)
    
    if (!data.text || data.text.trim().length === 0) {
      throw new Error('PDF文件内容为空或无法提取文本')
    }
    
    return {
      text: data.text,
      pages: data.numpages,
      info: data.info
    }
  } catch (error) {
    console.error(`PDF 解析失败: ${error.message}`, { filePath })
    throw new Error(`PDF 解析失败: ${error.message}`)
  }
}

/**
 * 从 DOCX 文件提取文本
 */
export const extractFromDOCX = async (filePath) => {
  try {
    // 检查文件是否存在
    checkFileExists(filePath)
    
    const result = await mammoth.extractRawText({ path: filePath })
    
    if (!result.value || result.value.trim().length === 0) {
      throw new Error('DOCX文件内容为空或无法提取文本')
    }
    
    return {
      text: result.value,
      pages: 1, // DOCX 不提供页数信息
      info: {}
    }
  } catch (error) {
    console.error(`DOCX 解析失败: ${error.message}`, { filePath })
    throw new Error(`DOCX 解析失败: ${error.message}`)
  }
}

/**
 * 根据文件类型提取文本
 */
export const extractText = async (filePath, fileType) => {
  try {
    // 检查文件路径是否存在
    if (!filePath) {
      throw new Error('文件路径不能为空')
    }
    
    // 确保文件路径是绝对路径
    const absolutePath = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath)
    
    switch (fileType.toLowerCase()) {
      case 'pdf':
        return await extractFromPDF(absolutePath)
      case 'docx':
        return await extractFromDOCX(absolutePath)
      default:
        throw new Error(`不支持的文件类型: ${fileType}`)
    }
  } catch (error) {
    console.error(`文本提取失败: ${error.message}`, { filePath, fileType })
    throw error
  }
}

/**
 * 获取文件信息
 */
export const getFileInfo = (file) => {
  const ext = file.originalname.split('.').pop().toLowerCase()
  return {
    originalName: file.originalname,
    fileName: file.filename,
    filePath: file.path,
    fileType: ext,
    fileSize: file.size,
    mimeType: file.mimetype
  }
}