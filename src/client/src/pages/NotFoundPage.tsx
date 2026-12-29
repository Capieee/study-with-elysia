import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';

export function NotFoundPage() {
  return (
    <AuthLayout title="Không tìm thấy trang" subtitle="Đường dẫn này không tồn tại hoặc đã được chuyển đi.">
      <Link to="/" className="btn-primary">Về trang tổng quan</Link>
    </AuthLayout>
  );
}
