'use client';

import { useState } from 'react';
import { Service } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ServiceForm } from './service-form';
import { toggleServiceActive, deleteService } from '@/actions/service';
import { toast } from 'sonner';

type ServiceListProps = {
  services: Service[];
};

export function ServiceList({ services: initialServices }: ServiceListProps) {
  const [services, setServices] = useState(initialServices);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const handleToggleActive = async (id: string) => {
    const result = await toggleServiceActive(id);
    if (result.success) {
      setServices((prev) =>
        prev.map((s) => (s.id === id && result.data ? result.data : s))
      );
      toast.success('서비스 상태가 변경되었습니다.');
    } else {
      toast.error(result.error || '상태 변경에 실패했습니다.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;

    const result = await deleteService(id);
    if (result.success) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      toast.success('서비스가 삭제되었습니다.');
    } else {
      toast.error(result.error || '삭제에 실패했습니다.');
    }
  };

  const handleEdit = (service: Service) => {
    setSelectedService(service);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setSelectedService(null);
    setIsFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">서비스 관리</h2>
        <Button onClick={handleCreate}>+ 새 서비스</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>서비스명</TableHead>
            <TableHead>소요시간</TableHead>
            <TableHead>가격</TableHead>
            <TableHead>상태</TableHead>
            <TableHead className="text-right">작업</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service) => (
            <TableRow key={service.id}>
              <TableCell className="font-medium">{service.name}</TableCell>
              <TableCell>{service.duration}분</TableCell>
              <TableCell>₩{service.price.toLocaleString()}</TableCell>
              <TableCell>
                <Badge variant={service.isActive ? 'default' : 'secondary'}>
                  {service.isActive ? '활성' : '비활성'}
                </Badge>
              </TableCell>
              <TableCell className="text-right space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(service)}
                >
                  수정
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleActive(service.id)}
                >
                  {service.isActive ? '비활성화' : '활성화'}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(service.id)}
                >
                  삭제
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ServiceForm
        service={selectedService}
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSuccess={(newService) => {
          if (selectedService) {
            setServices((prev) =>
              prev.map((s) => (s.id === newService.id ? newService : s))
            );
          } else {
            setServices((prev) => [...prev, newService]);
          }
          setIsFormOpen(false);
        }}
      />
    </div>
  );
}
