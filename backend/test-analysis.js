import axios from 'axios';

async function testAnalysis() {
    try {
        console.log('开始测试分析功能...');
        
        // 1. 登录（使用合同所有者账户）
        console.log('1. 登录...');
        const loginResponse = await axios.post('http://localhost:5001/auth/login', {
            email: 'wang1528766955@qq.com',
            password: 'password123'
        });
        
        if (!loginResponse.data || !loginResponse.data.data || !loginResponse.data.data.token) {
            throw new Error('登录失败: ' + JSON.stringify(loginResponse.data));
        }
        
        const token = loginResponse.data.data.token;
        console.log('登录成功，token:', token.substring(0, 20) + '...');
        
        // 2. 获取分析结果（合同ID: 0bb59b9c-ebb4-45e1-9e0c-7461630e2a42）
        console.log('2. 获取分析结果...');
        const analysisResponse = await axios.get('http://localhost:5001/analysis/contract/0bb59b9c-ebb4-45e1-9e0c-7461630e2a42', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('获取分析结果成功!');
        console.log('分析结果:', JSON.stringify(analysisResponse.data, null, 2));
        
        // 3. 启动分析
        console.log('3. 启动合同分析...');
        const startAnalysisResponse = await axios.post('http://localhost:5001/analysis/contract/0bb59b9c-ebb4-45e1-9e0c-7461630e2a42/analyze', {}, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('启动分析成功!');
        console.log('启动响应:', JSON.stringify(startAnalysisResponse.data, null, 2));
        
    } catch (error) {
        console.error('测试失败:', error.response ? error.response.data : error.message);
        
        if (error.response) {
            console.error('状态码:', error.response.status);
            console.error('错误详情:', error.response.data);
        }
    }
}

testAnalysis();