import {
  PawPrint,
  Cpu,
  Utensils,
  Bus,
  BriefcaseBusiness,
  Globe2,
  type LucideIcon,
} from 'lucide-react';

interface WorldPresentation {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  tone: string;
}
export const worldPresentation: Record<string, WorldPresentation> = {
  animals: {
    title: 'Thế giới động vật',
    subtitle: 'Từ cánh rừng đến đáy đại dương.',
    icon: PawPrint,
    color: '#BEF264',
    tone: 'forest',
  },
  technology: {
    title: 'Vũ trụ công nghệ',
    subtitle: 'Giải mã những thiết bị quen thuộc.',
    icon: Cpu,
    color: '#A7BFFD',
    tone: 'blue',
  },
  food: {
    title: 'Hành trình ẩm thực',
    subtitle: 'Manh mối nằm trong từng hương vị.',
    icon: Utensils,
    color: '#F3BE85',
    tone: 'orange',
  },
  transport: {
    title: 'Muôn nẻo chuyển động',
    subtitle: 'Trên mặt đất, dưới nước và trên không.',
    icon: Bus,
    color: '#9AD8CE',
    tone: 'teal',
  },
  careers: {
    title: 'Thế giới nghề nghiệp',
    subtitle: 'Mỗi công việc có dấu vết riêng.',
    icon: BriefcaseBusiness,
    color: '#D5B6EF',
    tone: 'purple',
  },
  geography: {
    title: 'Dấu chân địa lý',
    subtitle: 'Tìm một quốc gia qua các đặc điểm.',
    icon: Globe2,
    color: '#E3D58B',
    tone: 'gold',
  },
};
