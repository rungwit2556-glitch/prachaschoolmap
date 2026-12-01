export type LocationCategory = 'classroom' | 'activity' | 'facility';

export interface CampusLocation {
  id: string;
  mapNumber?: string;
  name: string;
  shortName: string;
  subtitle: string;
  category: LocationCategory;
  badgeColor: string;
  description: string;
  position: [number, number, number];
  labelOffset: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export const OVERVIEW_VIEW = {
  position: [10, 54, 78] as [number, number, number],
  target: [0, 1, 2] as [number, number, number],
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'chalerm-phrakiat',
    name: 'อาคารเฉลิมพระเกียรติ',
    shortName: 'อาคารเฉลิมพระเกียรติ',
    subtitle: 'อาคารอำนวยการและห้องเรียนหลัก (2 ชั้น)',
    category: 'classroom',
    badgeColor: '#9333ea',
    description:
      'อาคารเรียน 2 ชั้นทรงไทยประยุกต์หลังคาสีแดงสดใส ตั้งอยู่บริเวณด้านหน้าศูนย์กลางของโรงเรียน เป็นอาคารต้อนรับและห้องบริหารงานหลัก',
    position: [-8, 0, 26],
    labelOffset: [-8, 9.2, 26],
    cameraPosition: [-8, 13, 45],
    cameraTarget: [-8, 3, 26],
  },
  {
    id: 'building-1-blue',
    mapNumber: '1',
    name: 'อาคารฟ้า ป.4–ป.6',
    shortName: 'อาคารฟ้า ป.4–ป.6',
    subtitle: 'อาคารเรียนระดับชั้นประถมศึกษาตอนปลาย',
    category: 'classroom',
    badgeColor: '#0ea5e9',
    description:
      'อาคารเรียน 2 ชั้นหลังคาสีฟ้าสดใส สำหรับนักเรียนระดับชั้นประถมศึกษาปีที่ 4 ถึงปีที่ 6 ตั้งอยู่ถัดจากอาคารเฉลิมพระเกียรติ',
    position: [-9, 0, 14],
    labelOffset: [-9, 8.6, 14],
    cameraPosition: [-2, 13, 31],
    cameraTarget: [-9, 3, 14],
  },
  {
    id: 'building-2-k3',
    mapNumber: '2',
    name: 'อาคารอนุบาล 3',
    shortName: 'อาคารอนุบาล 3',
    subtitle: 'อาคารเรียนระดับปฐมวัย (อนุบาล 3)',
    category: 'classroom',
    badgeColor: '#a855f7',
    description:
      'อาคารแฝดหลังคาสีม่วงสดใสฝั่งตะวันตก ล้อมรอบด้วยรั้วเตี้ยสีขาวและสนามเด็กเล่น สำหรับนักเรียนชั้นอนุบาล 3',
    position: [-34, 0, 3],
    labelOffset: [-34, 6.8, 3],
    cameraPosition: [-22, 14, 21],
    cameraTarget: [-34, 2, 3],
  },
  {
    id: 'building-3-yellow',
    mapNumber: '3',
    name: 'อาคารสีเหลือง ป.1–ป.3',
    shortName: 'อาคารสีเหลือง ป.1–ป.3',
    subtitle: 'อาคารเรียนระดับชั้นประถมศึกษาตอนต้น',
    category: 'classroom',
    badgeColor: '#f59e0b',
    description:
      'อาคารเรียน 2 ชั้นสีเหลืองสดใสพร้อมมุขทางเข้าด้านหน้า สำหรับนักเรียนระดับชั้นประถมศึกษาปีที่ 1 ถึงปีที่ 3',
    position: [-18, 0, -14],
    labelOffset: [-18, 8.6, -14],
    cameraPosition: [-15, 13, 4],
    cameraTarget: [-18, 3, -14],
  },
  {
    id: 'building-4-k12',
    mapNumber: '4',
    name: 'อาคารอนุบาล 1–2',
    shortName: 'อาคารอนุบาล 1–2',
    subtitle: 'อาคารเรียนระดับปฐมวัย (อนุบาล 1–2)',
    category: 'classroom',
    badgeColor: '#ef4444',
    description:
      'อาคารเรียนชั้นเดียวหลังคาทรงจั่วสีแดงอมส้มสดใส พื้นที่กว้างขวางปลอดภัยสำหรับนักเรียนชั้นอนุบาล 1 และอนุบาล 2',
    position: [-18, 0, 2],
    labelOffset: [-18, 7.2, 2],
    cameraPosition: [-10, 13, 19],
    cameraTarget: [-18, 2.5, 2],
  },
  {
    id: 'activity-plaza',
    mapNumber: '5',
    name: 'ลานปูน (ลานกิจกรรมเอนกประสงค์)',
    shortName: 'ลานกิจกรรม (ลานปูน)',
    subtitle: 'ลานเอนกประสงค์และกิจกรรมกลางแจ้ง',
    category: 'activity',
    badgeColor: '#22c55e',
    description:
      'ลานปูนเอนกประสงค์ฝั่งตะวันออก สำหรับจัดกิจกรรมหน้าเสาธง กิจกรรมโรงเรียน และนันทนาการกลางแจ้ง',
    position: [27, 0, 8],
    labelOffset: [27, 4.8, 8],
    cameraPosition: [36, 13, 24],
    cameraTarget: [27, 1, 8],
  },
  {
    id: 'green-secondary',
    name: 'อาคารสีเขียวมัธยม ม.1–ม.3',
    shortName: 'อาคารสีเขียว ม.1–ม.3',
    subtitle: 'อาคารเรียนระดับชั้นมัธยมศึกษาตอนต้น',
    category: 'classroom',
    badgeColor: '#15803d',
    description:
      'อาคารเรียน 2 ชั้นสำหรับนักเรียนระดับชั้นมัธยมศึกษาปีที่ 1 ถึงปีที่ 3 ตั้งอยู่ด้านทิศตะวันตกเฉียงเหนือติดสนามฟุตบอล',
    position: [-7, 0, -25],
    labelOffset: [-7, 8.2, -25],
    cameraPosition: [4, 13, -8],
    cameraTarget: [-7, 3, -25],
  },
  {
    id: 'building-8-pink',
    mapNumber: '8',
    name: 'อาคารสีชมพู',
    shortName: 'อาคารสีชมพู',
    subtitle: 'อาคารเรียนฝั่งทิศเหนือและลานเสาธงหลัก',
    category: 'classroom',
    badgeColor: '#ec4899',
    description:
      'อาคารเรียน 2 ชั้นผนังสีชมพูอ่อนตั้งเด่นอยู่ฝั่งทิศเหนือด้านหลังสนามฟุตบอล พร้อมแท่นเสาธงชาติบริเวณด้านหน้าอาคาร',
    position: [14, 0, -31],
    labelOffset: [14, 8.8, -31],
    cameraPosition: [14, 15, -10],
    cameraTarget: [14, 3, -31],
  },
  {
    id: 'football-field',
    mapNumber: '9',
    name: 'สนามกีฬา (สนามฟุตบอล)',
    shortName: 'สนามฟุตบอล',
    subtitle: 'สนามฟุตบอลมาตรฐานและลู่วิ่งรอบสนาม',
    category: 'activity',
    badgeColor: '#16a34a',
    description:
      'สนามฟุตบอลหญ้าเขียวขจีขนาดใหญ่ใจกลางโซนทิศเหนือ ล้อมด้วยขอบลู่วิ่งและเสาไฟส่องสว่างรอบสนามสำหรับแข่งขันกีฬา',
    position: [14, 0, -9],
    labelOffset: [14, 5.5, -9],
    cameraPosition: [14, 24, 16],
    cameraTarget: [14, 0.5, -9],
  },
  {
    id: 'canteen',
    name: 'โรงอาหาร',
    shortName: 'โรงอาหาร',
    subtitle: 'ศูนย์อาหารและโภชนาการนักเรียน',
    category: 'facility',
    badgeColor: '#e11d48',
    description:
      'โรงอาหารโปร่งสบายหลังคาสีแดงบริเวณมุมด้านหน้าทิศตะวันตกเฉียงใต้ มีโต๊ะรับประทานอาหารสำหรับนักเรียนและบุคลากร',
    position: [-32, 0, 28],
    labelOffset: [-32, 6.8, 28],
    cameraPosition: [-32, 11, 44],
    cameraTarget: [-32, 2, 28],
  },
  {
    id: 'gymnasium',
    name: 'โรงยิม',
    shortName: 'โรงยิม',
    subtitle: 'อาคารพลศึกษาและกีฬาในร่ม',
    category: 'activity',
    badgeColor: '#2563eb',
    description:
      'โรงยิมหลังคาสีน้ำเงินอมเทาตั้งอยู่ใจกลางโรงเรียน ติดถนนหลักและเสาธงชาติ ใช้จัดการเรียนการสอนพลศึกษาและกีฬาในร่ม',
    position: [1, 0, 3],
    labelOffset: [1, 7.6, 3],
    cameraPosition: [11, 13, 19],
    cameraTarget: [1, 2.5, 3],
  },
  {
    id: 'buddha-shrine',
    name: 'องค์พระ (ศาลาพระพุทธรูป)',
    shortName: 'องค์พระ',
    subtitle: 'พระพุทธรูปประจำโรงเรียนเทศบาลท่าเรือประชานุกูล',
    category: 'facility',
    badgeColor: '#eab308',
    description:
      'มณฑปหลังคาทรงไทยสีทองอร่ามประดิษฐานองค์พระพุทธรูปประจำโรงเรียน เป็นศูนย์รวมจิตใจของคณะครูและนักเรียน',
    position: [7.5, 0, 15],
    labelOffset: [7.5, 6.4, 15],
    cameraPosition: [15, 7, 25],
    cameraTarget: [7.5, 2.2, 15],
  },
  {
    id: 'garden',
    name: 'สวนหย่อม',
    shortName: 'สวนหย่อม',
    subtitle: 'สวนพักผ่อนและพันธุ์ไม้ประดับ',
    category: 'facility',
    badgeColor: '#10b981',
    description:
      'สวนหย่อมร่มรื่นบริเวณด้านหน้าฝั่งตะวันออก ตกแต่งด้วยทางเดินหิน พุ่มไม้ดอกสีชมพูสดใส และม้านั่งพักผ่อน',
    position: [27, 0, 21],
    labelOffset: [27, 5.2, 21],
    cameraPosition: [35, 11, 35],
    cameraTarget: [27, 1.2, 21],
  },
  {
    id: 'main-gate',
    name: 'ประตูทางเข้าและป้ายโรงเรียน',
    shortName: 'ประตูหน้าโรงเรียน',
    subtitle: 'ซุ้มประตูและป้ายชื่อโรงเรียนเทศบาลท่าเรือประชานุกูล',
    category: 'facility',
    badgeColor: '#0284c7',
    description:
      'ประตูทางเข้าหลักติดถนนเทศบาล พร้อมป้ายชื่อ "โรงเรียนเทศบาลท่าเรือประชานุกูล" และโคมไฟส่องสว่างต้อนรับในยามค่ำคืน',
    position: [19, 0, 36.5],
    labelOffset: [20, 6.8, 36.5],
    cameraPosition: [21, 9, 53],
    cameraTarget: [19, 2.5, 36.5],
  },
];
