import axios from 'axios';
import fs from 'fs';
import FormData from 'form-data';

async function testUpload() {
    try {
        console.log('开始测试上传功能...');
        
    // 1. 先测试登录（使用现有用户）
    console.log('1. 测试登录...');
    const loginResponse = await axios.post('http://localhost:5001/auth/login', {
        email: 'test@example.com',
        password: 'password123'
    });
    
    if (!loginResponse.data || !loginResponse.data.data || !loginResponse.data.data.token) {
        throw new Error('登录失败: ' + JSON.stringify(loginResponse.data));
    }
    
    const token = loginResponse.data.data.token;
    console.log('登录成功，token:', token.substring(0, 20) + '...');
        
        // 2. 创建测试文件
        console.log('2. 创建测试文件...');
        const testFileContent = '这是一个测试合同文件内容';
        fs.writeFileSync('test.pdf', testFileContent);
        
        // 3. 测试上传
        console.log('3. 测试文件上传...');
        const formData = new FormData();
        formData.append('file', fs.createReadStream('test.pdf'));
        
        const uploadResponse = await axios.post('http://localhost:5001/contracts/upload', formData, {
            headers: {
                'Authorization': `Bearer ${token}`,
                ...formData.getHeaders()
            }
        });
        
        console.log('上传成功!');
        console.log('响应数据:', uploadResponse.data);
        
        // 4. 清理测试文件
        fs.unlinkSync('test.pdf');
        
    } catch (error) {
        console.error('测试失败:', error.response ? error.response.data : error.message);
        
        if (error.response) {
            console.error('状态码:', error.response.status);
            console.error('错误详情:', error.response.data);
        }
    }
}

testUpload();