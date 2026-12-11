import { useId } from 'react';
import { ASSISTANT_NAME } from '@/config/assistant';
import { cn } from '@/utils/cn';

// Khung, độ dày vòng (do đường viền của `apex-orb` quyết định, xem remake.css) và cỡ icon theo từng cỡ logo
const SIZES = {
  xs: { box: 'size-5', ring: 'border-2', icon: 11 },
  sm: { box: 'size-7', ring: 'border-[3px]', icon: 16 },
  lg: { box: 'size-14', ring: 'border-4', icon: 30 },
} as const;

/** Biểu tượng APEX: bánh răng bị một tia sét xẻ chéo (vector hóa từ logo thương hiệu), tô gradient xanh lá - xanh dương như bản gốc */
function ApexGlyph({ size }: { size: number }) {
  const gradId = useId();
  return (
    <svg aria-hidden width={size} height={size} viewBox="57 61 903 903" fillRule="evenodd">
      <defs>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="930" y1="61" x2="87" y2="964">
          <stop offset="0" stopColor="#5bcc3a" />
          <stop offset="0.5" stopColor="#25b896" />
          <stop offset="1" stopColor="#0aa3e8" />
        </linearGradient>
      </defs>
      <path fill={`url(#${gradId})`} d="M121.4 943.6C168.4 912.3 214.1 880.5 274.5 837.0C281.1 832.3 306.8 813.9 331.5 796.2C356.2 778.6 380.6 761.2 385.5 757.6C399.9 747.1 400.1 747.1 405.6 750.0C411.2 752.9 410.6 751.5 416.9 779.0C423.3 807.3 424.2 809.6 428.3 810.9C433.8 812.5 456.9 816.0 479.0 818.5C496.8 820.6 495.1 822.1 506.6 794.4C519.6 763.1 516.4 766.8 532.2 764.8C539.5 763.8 552.4 761.7 560.9 760.0C569.4 758.3 577.1 757.2 578.0 757.5C579.0 757.8 588.4 767.0 598.9 778.0C609.5 788.9 619.0 798.2 620.2 798.6C621.6 799.0 625.2 797.7 631.9 794.2C649.4 785.0 674.8 770.5 677.5 768.2C680.8 765.3 680.9 766.2 674.4 733.1L669.8 709.8L689.6 689.9C703.0 676.5 710.2 670.0 711.6 670.0C712.8 670.0 723.7 672.2 735.8 675.0C763.5 681.3 763.1 681.3 767.3 675.4C771.3 669.8 787.7 641.3 793.1 630.7C798.1 621.0 799.3 623.2 776.3 600.1C766.8 590.5 758.8 581.9 758.5 580.9C758.2 580.0 759.5 571.2 761.4 561.4C763.4 551.5 765.4 539.7 766.0 535.0C766.7 530.3 767.6 526.0 768.1 525.3C768.7 524.7 779.9 519.6 793.0 514.0C806.1 508.4 817.5 503.1 818.2 502.3C819.1 501.2 819.4 498.2 819.2 492.6C818.8 480.2 814.3 441.7 812.9 438.7C811.3 435.3 807.9 434.2 781.0 428.9C769.7 426.6 760.0 424.4 759.4 423.9C758.7 423.4 754.8 415.2 750.6 405.7C741.9 386.2 734.4 372.3 731.1 370.2C729.0 368.7 727.7 369.9 690.7 407.5C669.7 428.8 652.1 446.9 651.7 447.7C651.1 448.7 651.7 451.2 653.3 454.8C666.1 483.6 668.6 524.1 659.5 555.5C643.3 611.2 597.0 653.7 538.9 666.1C524.8 669.2 491.7 669.4 476.6 666.6C451.9 662.1 431.7 653.3 412.7 638.8L404.8 632.8L395.1 642.7C383.6 654.4 278.6 762.3 258.5 783.0C250.8 791.0 230.1 812.4 212.4 830.5C166.6 877.6 90.2 959.1 87.7 963.6C85.8 966.9 90.9 963.9 121.4 943.6ZM328.2 627.3C347.9 607.6 364.3 590.7 364.6 589.8C364.9 588.8 363.3 584.1 361.0 579.1C342.0 537.7 342.1 489.6 361.5 449.3C388.7 392.5 447.5 357.8 512.0 360.3C550.0 361.8 579.7 373.4 609.5 398.3C614.4 402.4 619.0 405.6 619.6 405.3C620.3 405.1 627.1 398.0 634.7 389.7C642.3 381.3 654.6 368.0 662.0 360.0C705.0 313.6 725.5 291.2 750.5 263.5C765.8 246.4 782.9 227.6 788.5 221.5C794.1 215.4 804.9 203.5 812.6 194.9C820.2 186.4 836.4 168.4 848.5 154.9C867.3 134.2 882.8 116.7 924.8 69.2C928.4 65.2 931.1 61.7 930.8 61.5C930.6 61.2 926.1 64.0 920.9 67.7C915.7 71.3 891.9 88.1 868.0 104.8C822.5 136.7 804.6 149.5 756.5 184.3C740.5 195.9 721.6 209.6 714.5 214.7C707.4 219.9 693.2 230.2 683.0 237.6C631.7 274.8 621.5 282.0 620.1 282.0C619.2 281.9 614.5 279.8 609.5 277.2C598.4 271.4 598.2 270.9 594.0 249.5C587.6 216.5 589.0 218.8 573.5 216.0C559.1 213.4 531.0 210.0 524.4 210.0C517.8 210.0 517.0 211.0 507.0 231.0C498.2 248.6 492.3 258.8 490.1 259.9C489.2 260.4 485.6 261.1 482.0 261.5C473.5 262.4 452.3 265.8 443.7 267.6C431.0 270.2 432.2 271.0 402.6 238.8C397.2 232.9 391.9 227.8 390.9 227.5C388.2 226.6 339.2 249.8 332.9 254.9C329.9 257.3 330.0 258.9 334.4 286.8C339.4 317.6 340.4 313.3 324.9 327.5C317.7 334.1 308.9 342.8 305.3 346.8C301.7 350.7 297.8 354.3 296.5 354.6C295.3 354.9 286.0 353.6 275.9 351.6C244.3 345.5 243.4 345.4 239.7 350.3C236.8 354.2 219.0 385.9 214.4 395.5C209.2 406.2 208.4 404.7 231.6 427.4L252.2 447.5L249.7 460.0C248.3 466.9 246.5 478.8 245.5 486.5C244.6 494.2 243.4 501.5 242.9 502.8C242.0 505.2 230.2 511.3 209.1 520.4C202.9 523.1 196.6 526.3 195.2 527.5L192.7 529.6L194.4 545.1C196.6 564.3 200.7 589.5 202.1 592.1C203.7 595.2 206.3 595.8 232.2 599.0C249.2 601.1 256.8 602.5 258.0 603.5C259.0 604.4 261.7 609.5 264.0 614.8C269.5 627.5 284.7 657.3 287.2 660.5C288.3 661.9 289.9 663.0 290.8 663.0C291.7 663.0 308.5 646.9 328.2 627.3Z" />
    </svg>
  );
}

interface Props {
  size?: keyof typeof SIZES;
  /** `hover`: chỉ xoay khi rê chuột lên phần tử cha có class `group` */
  spin?: 'always' | 'hover';
  /** Quầng sáng mờ phía sau (dùng cho logo lớn) */
  glow?: boolean;
  /** Tắt vòng gradient (vd: nút trên thanh đầu trang), chỉ còn đĩa sáng viền mảnh */
  ring?: boolean;
  className?: string;
}

/** Logo trợ lý APEX: một khối tròn sáng, vòng màu xoay ôm sát mép. Chỉ để trang trí (aria-hidden) */
export function ApexMark({ size = 'sm', spin = 'always', glow = false, ring = true, className }: Props) {
  const s = SIZES[size];
  const spinning = spin === 'always' ? 'apex-spin' : 'group-hover:apex-spin';
  return (
    <span aria-hidden className={cn('relative inline-flex flex-none rounded-full', className)}>
      {glow && <span className={cn('apex-glow absolute -inset-1.5 rounded-full opacity-35 blur-md', spinning)} />}
      <span
        className={cn(
          'relative flex items-center justify-center rounded-full',
          s.box,
          ring
            ? ['apex-orb', s.ring, spinning]
            : 'bg-white shadow-[inset_0_0_0_1px_rgb(4_88_99/0.18),0_1px_2px_rgb(4_88_99/0.15)]',
        )}
      >
        <ApexGlyph size={s.icon} />
      </span>
    </span>
  );
}

/**
 * Huy hiệu APEX ở đầu cửa sổ trợ lý: icon và tên trên cùng một khối gradient, vòng màu xoay ôm sát mép
 * (cùng kỹ thuật viền trong suốt + nền hai lớp với `ApexMark`).
 */
export function ApexBadge({ className }: { className?: string }) {
  return (
    <span className={cn('apex-orb-dark apex-spin inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 align-middle font-heading text-sm font-semibold tracking-wide text-white', className)}>
      <span aria-hidden className="flex size-5 items-center justify-center rounded-full bg-white">
        <ApexGlyph size={14} />
      </span>
      {ASSISTANT_NAME}
    </span>
  );
}
