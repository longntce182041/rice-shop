import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

export function getApiErrorMessage(err, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') {
  if (err?.response?.data?.error) {
    return err.response.data.error;
  }
  if (err?.message === 'Network Error') {
    return 'Không thể kết nối tới máy chủ (port 3001). Vui lòng kiểm tra cửa sổ khởi chạy ứng dụng.';
  }
  return err?.message || fallback;
}

export default axiosClient;
