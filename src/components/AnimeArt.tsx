import React from 'react';
import type { FoodItem, PillShape, TimeSlotId } from '../types/supplement';

export type MascotMood = 'happy' | 'cheer' | 'thinking' | 'proud' | 'sleepy';

/**
 * 维小熊 (小橘熊) — 100% Original Lineless Geometric Flat-Vector Honey Bear Wellness IP Mascot!
 * Warm honey-apricot bear with a fresh Vitamin-C tangerine on its head & mini capsule badge.
 */
export const VitaMascot: React.FC<{
  mood?: MascotMood;
  size?: number;
  className?: string;
}> = ({ mood = 'happy', size = 112, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="维小熊 元气补剂小熊吉祥物"
    >
      {/* Soft Ground Shadow */}
      <ellipse cx="70" cy="129" rx="38" ry="7" fill="#F2E7D5" />

      {/* Plump Rounded Honey Bear Body */}
      <rect x="30" y="76" width="80" height="50" rx="25" fill="#E68F46" />
      {/* Cozy Cream Belly Patch */}
      <ellipse cx="70" cy="107" rx="25" ry="16" fill="#FFEAD2" />
      {/* Little Mint-Blue Capsule Emblem on Tummy */}
      <g transform="rotate(-18 70 108)">
        <rect x="63" y="102" width="14" height="8" rx="4" fill="#58CC02" />
        <path d="M70 102 H73 A4 4 0 0 1 73 110 H70 Z" fill="#1CB0F6" />
      </g>

      {/* Little Bear Paws */}
      {mood === 'cheer' || mood === 'proud' ? (
        <>
          <ellipse cx="29" cy="86" rx="11" ry="8" transform="rotate(-35 29 86)" fill="#D9823B" />
          <ellipse cx="111" cy="86" rx="11" ry="8" transform="rotate(35 111 86)" fill="#D9823B" />
        </>
      ) : (
        <>
          <ellipse cx="44" cy="122" rx="11" ry="6.5" fill="#C9732E" />
          <ellipse cx="96" cy="122" rx="11" ry="6.5" fill="#C9732E" />
          <ellipse cx="36" cy="99" rx="9" ry="7" transform="rotate(18 36 99)" fill="#D9823B" />
          <ellipse cx="104" cy="99" rx="9" ry="7" transform="rotate(-18 104 99)" fill="#D9823B" />
        </>
      )}

      {/* Iconic Round Bear Ears */}
      <circle cx="38" cy="46" r="13" fill="#D9823B" />
      <circle cx="38" cy="46" r="7" fill="#F7C59F" />
      <circle cx="102" cy="46" r="13" fill="#D9823B" />
      <circle cx="102" cy="46" r="7" fill="#F7C59F" />

      {/* Big Chubby Rounded Bear Head */}
      <rect x="28" y="38" width="84" height="62" rx="31" fill="#F29F58" />

      {/* Soft Cream Bear Muzzle */}
      <ellipse cx="70" cy="77" rx="24" ry="16" fill="#FFEAD2" />

      {/* Signature Vitamin-C Mini Tangerine + Leaf on Top! */}
      <g transform={mood === 'cheer' ? 'translate(0 -4)' : undefined}>
        <circle cx="70" cy="25" r="14" fill="#FF9600" />
        <ellipse cx="64.5" cy="20" rx="4.5" ry="3" transform="rotate(-24 64.5 20)" fill="#FFC800" opacity="0.85" />
        <path d="M70 12 C73 3, 85 4, 86 11 C80 15, 74 14, 70 12 Z" fill="#58CC02" />
        <path d="M70 12 C67 6, 59 7, 59 12 C63 14, 67 14, 70 12 Z" fill="#89E219" />
      </g>

      {/* Rosy Cheek Dots */}
      <ellipse cx="40" cy="73" rx="6.5" ry="4" fill="#FF899E" opacity="0.65" />
      <ellipse cx="100" cy="73" rx="6.5" ry="4" fill="#FF899E" opacity="0.65" />

      {/* Eyes by Mood */}
      {mood === 'sleepy' ? (
        <>
          <path d="M43 63 Q49 69 55 63" stroke="#3C2A1E" strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <path d="M85 63 Q91 69 97 63" stroke="#3C2A1E" strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <text x="108" y="32" fontSize="15" fontWeight="900" fill="#CE82FF">Z</text>
          <text x="120" y="21" fontSize="11" fontWeight="900" fill="#A568CC">z</text>
        </>
      ) : mood === 'cheer' ? (
        <>
          <path d="M43 65 Q49 57 55 65" stroke="#3C2A1E" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M85 65 Q91 57 97 65" stroke="#3C2A1E" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M16 32 L19 24 L22 32 L30 35 L22 38 L19 46 L16 38 L8 35 Z" fill="#FFC800" />
          <path d="M120 26 L122 20 L124 26 L130 28 L124 30 L122 36 L120 30 L114 28 Z" fill="#1CB0F6" />
        </>
      ) : mood === 'proud' ? (
        <>
          {/* Cool Sky-Gold Sunglasses for 100% Completion */}
          <rect x="37" y="54" width="26" height="16" rx="8" fill="#3C2A1E" />
          <rect x="77" y="54" width="26" height="16" rx="8" fill="#3C2A1E" />
          <rect x="61" y="59" width="18" height="4" rx="2" fill="#3C2A1E" />
          <path d="M43 59 L49 59" stroke="#FFC800" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M83 59 L89 59" stroke="#FFC800" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M116 24 L119 16 L122 24 L130 27 L122 30 L119 38 L116 30 L108 27 Z" fill="#FFC800" />
        </>
      ) : (
        <>
          <circle cx="49" cy="63" r="5.6" fill="#3C2A1E" />
          <circle cx="47.2" cy="61" r="2.1" fill="#FFFFFF" />
          <circle cx="91" cy="63" r="5.6" fill="#3C2A1E" />
          <circle cx="89.2" cy="61" r="2.1" fill="#FFFFFF" />

          {/* Smart Sky-Blue Lab Glasses when checking Blood Labs */}
          {mood === 'thinking' && (
            <g>
              <circle cx="49" cy="63" r="12" stroke="#1CB0F6" strokeWidth="3.2" fill="#DDF4FF" fillOpacity="0.28" />
              <circle cx="91" cy="63" r="12" stroke="#1CB0F6" strokeWidth="3.2" fill="#DDF4FF" fillOpacity="0.28" />
              <line x1="61" y1="63" x2="79" y2="63" stroke="#1CB0F6" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          )}
        </>
      )}

      {/* Adorable Capybara Nose & "w" Smile */}
      <ellipse cx="70" cy="71.5" rx="6" ry="4" fill="#5C3D28" />
      {mood === 'cheer' ? (
        <path d="M63 79 Q70 88 77 79 Z" fill="#FF6B7A" />
      ) : (
        <path
          d="M61 80 Q65.5 85 70 80 Q74.5 85 79 80"
          stroke="#5C3D28"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Little Vitamin Capsule Hugged on the Right */}
      {(mood === 'happy' || mood === 'thinking') && (
        <g transform="rotate(-20 111 104)">
          <rect x="103" y="92" width="16" height="26" rx="8" fill="#FFFFFF" />
          <path d="M103 105 V100 A8 8 0 0 1 119 100 V105 Z" fill="#1CB0F6" />
          <path d="M103 105 V110 A8 8 0 0 0 119 110 V105 Z" fill="#58CC02" />
        </g>
      )}
    </svg>
  );
};

/**
 * Duolingo-Style Lineless Geometric Flat Supplement Icon
 */
export const PillIllustration: React.FC<{
  shape: PillShape;
  color: string;
  size?: number;
}> = ({ shape, color, size = 44 }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="3" width="50" height="50" rx="16" fill="#F7F7F7" />
      <rect x="3" y="3" width="50" height="46" rx="16" fill={color} fillOpacity="0.16" />

      {shape === 'softgel' && (
        <g transform="rotate(-26 28 28)">
          <ellipse cx="28" cy="28" rx="11.5" ry="17.5" fill={color} />
          <path d="M23 19 Q21 26 23 34" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
          <circle cx="25" cy="28" r="1.8" fill="#2B2B2B" />
          <circle cx="31.5" cy="28" r="1.8" fill="#2B2B2B" />
          <path d="M26.8 31.8 Q28.2 33.8 29.8 31.8" stroke="#2B2B2B" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {shape === 'capsule' && (
        <g transform="rotate(-28 28 28)">
          <rect x="18" y="10" width="20" height="36" rx="10" fill="#FFFFFF" />
          <path d="M18 28 V20 A10 10 0 0 1 38 20 V28 Z" fill={color} />
          <path d="M23 16 Q24 13.5 28 13.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          <circle cx="24.5" cy="34.5" r="1.8" fill="#2B2B2B" />
          <circle cx="31.5" cy="34.5" r="1.8" fill="#2B2B2B" />
          <path d="M26.5 37.5 Q28 39.5 29.5 37.5" stroke="#2B2B2B" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      )}

      {shape === 'tablet' && (
        <g>
          <circle cx="28" cy="29.5" r="15" fill={color} opacity="0.45" />
          <circle cx="28" cy="27" r="15" fill={color} />
          <circle cx="28" cy="27" r="11" fill="#FFFFFF" fillOpacity="0.24" />
          <line x1="17" y1="22" x2="39" y2="22" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <circle cx="23.5" cy="29" r="1.9" fill="#2B2B2B" />
          <circle cx="32.5" cy="29" r="1.9" fill="#2B2B2B" />
          <path d="M26 33 Q28 35.5 30 33" stroke="#2B2B2B" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {shape === 'powder' && (
        <g>
          <path d="M15 26 H41 L37.5 43 C37 45 35.5 46 33.5 46 H22.5 C20.5 46 19 45 18.5 43 Z" fill={color} />
          <path d="M17 26 C19 18, 25 17, 28 17 C31 17, 37 18, 39 26 Z" fill="#FFFFFF" />
          <line x1="35" y1="21" x2="44" y2="12" stroke="#FF9600" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="35" r="1.8" fill="#2B2B2B" />
          <circle cx="32" cy="35" r="1.8" fill="#2B2B2B" />
          <path d="M26 38.5 Q28 40.5 30 38.5" stroke="#2B2B2B" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {(shape === 'drop' || shape === 'gummy') && (
        <g>
          <path d="M28 11 C28 11, 41 25, 41 34 A13 13 0 0 1 15 34 C15 25, 28 11, 28 11 Z" fill={color} />
          <path d="M21 31 Q21 37 25 39" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />
          <circle cx="24" cy="33" r="1.8" fill="#2B2B2B" />
          <circle cx="32" cy="33" r="1.8" fill="#2B2B2B" />
        </g>
      )}
    </svg>
  );
};

/**
 * Duolingo-Style Lineless Flat Cartoon Food Pairing Icons
 */
export const FoodIllustration: React.FC<{
  iconKey: FoodItem['iconKey'];
  size?: number;
}> = ({ iconKey, size = 34 }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      {iconKey === 'avocado' && (
        <g>
          <path d="M20 4 C28 4, 34 15, 34 25 C34 32, 28 36, 20 36 C12 36, 6 32, 6 25 C6 15, 12 4, 20 4 Z" fill="#58CC02" />
          <path d="M20 9 C25.5 9, 29.5 17, 29.5 25 C29.5 29.5, 25.5 32.5, 20 32.5 C14.5 32.5, 10.5 29.5, 10.5 25 C10.5 17, 14.5 9, 20 9 Z" fill="#D7FFB8" />
          <circle cx="20" cy="24" r="6.2" fill="#A66332" />
          <circle cx="18" cy="22" r="1.8" fill="#D49562" />
        </g>
      )}
      {iconKey === 'egg' && (
        <g>
          <path d="M12 10 C18 6, 31 8, 33 17 C35 25, 29 34, 20 34 C11 34, 5 28, 7 19 C8 15, 9 12, 12 10 Z" fill="#F2F2F2" />
          <path d="M12 9 C18 5, 31 7, 33 16 C35 24, 29 32, 20 32 C11 32, 5 26, 7 18 C8 14, 9 11, 12 9 Z" fill="#FFFFFF" />
          <circle cx="21" cy="20.5" r="7.2" fill="#FFC800" />
          <circle cx="18.8" cy="18.2" r="2.1" fill="#FFF5B8" />
        </g>
      )}
      {iconKey === 'nuts' && (
        <g>
          <ellipse cx="16" cy="22" rx="8.5" ry="11.5" transform="rotate(-20 16 22)" fill="#E09145" />
          <ellipse cx="26" cy="20" rx="7.5" ry="10.5" transform="rotate(24 26 20)" fill="#B86B28" />
        </g>
      )}
      {iconKey === 'salmon' && (
        <g>
          <path d="M6 26 L18 10 C26 10, 33 15, 35 24 L13 33 Z" fill="#FF7A59" />
          <path d="M15 15 L23 26 M21 13 L29 23" stroke="#FFE5DC" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {iconKey === 'citrus' && (
        <g>
          <circle cx="20" cy="21" r="13.5" fill="#FF9600" />
          <circle cx="20" cy="21" r="10" fill="#FFC800" />
          <path d="M20 11 V31 M10 21 H30 M13 14 L27 28 M27 14 L13 28" stroke="#FFF6D6" strokeWidth="1.8" />
          <path d="M20 7 C22 3, 28 3, 29 7 C26 9.5, 22 9, 20 7 Z" fill="#58CC02" />
        </g>
      )}
      {iconKey === 'kiwi' && (
        <g>
          <circle cx="20" cy="20" r="13.5" fill="#9E6B43" />
          <circle cx="20" cy="20" r="11" fill="#89E219" />
          <circle cx="20" cy="20" r="3.8" fill="#F0FFD6" />
          <circle cx="20" cy="13" r="1.3" fill="#3C3C3C" />
          <circle cx="27" cy="20" r="1.3" fill="#3C3C3C" />
          <circle cx="20" cy="27" r="1.3" fill="#3C3C3C" />
          <circle cx="13" cy="20" r="1.3" fill="#3C3C3C" />
        </g>
      )}
      {iconKey === 'berries' && (
        <g>
          <circle cx="14.5" cy="24" r="8" fill="#1CB0F6" />
          <circle cx="26" cy="24" r="8" fill="#FF4B4B" />
          <circle cx="20" cy="15" r="7.5" fill="#CE82FF" />
          <circle cx="18" cy="13" r="2" fill="#FFFFFF" opacity="0.7" />
        </g>
      )}
      {iconKey === 'yogurt' && (
        <g>
          <path d="M10 15 H30 L27 34 H13 Z" fill="#EBF7FF" />
          <rect x="8" y="10" width="24" height="6" rx="3" fill="#1CB0F6" />
          <circle cx="20" cy="24" r="4.5" fill="#FF6B9D" />
        </g>
      )}
      {iconKey === 'oats' && (
        <g>
          <path d="M7 20 H33 C33 29, 27 35, 20 35 C13 35, 7 29, 7 20 Z" fill="#FFC800" />
          <path d="M10 20 C12 12, 28 12, 30 20 Z" fill="#F4D5A6" />
          <circle cx="17" cy="17" r="1.8" fill="#B86B28" />
          <circle cx="23" cy="16" r="1.8" fill="#B86B28" />
        </g>
      )}
      {iconKey === 'olive_oil' && (
        <g>
          <rect x="16" y="5" width="8" height="7" rx="2.5" fill="#FF9600" />
          <path d="M15 12 H25 L30 23 V33 C30 35, 28 36, 26 36 H14 C12 36, 10 35, 10 33 V23 Z" fill="#B8E946" />
          <circle cx="20" cy="26" r="4.5" fill="#58CC02" />
        </g>
      )}
      {iconKey === 'meat' && (
        <g>
          <path d="M8 22 C8 13, 18 9, 27 12 C33 14, 34 22, 30 28 C26 33, 14 33, 10 28 C8.5 26, 8 24, 8 22 Z" fill="#FF5A5F" />
          <circle cx="23" cy="20" r="4.5" fill="#FFF3F0" />
        </g>
      )}
      {iconKey === 'banana' && (
        <g>
          <path d="M9 29 C19 34, 31 27, 33 10 C27 19, 19 23, 8 23 Z" fill="#FFC800" />
          <path d="M31 11 L34 7" stroke="#A66332" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {iconKey === 'water' && (
        <g>
          <path d="M20 5 C20 5, 32 18, 32 25.5 A12 12 0 0 1 8 25.5 C8 18, 20 5, 20 5 Z" fill="#1CB0F6" />
          <path d="M14.5 24 Q14.5 29.5 19 31" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
        </g>
      )}
      {iconKey === 'pepper' && (
        <g>
          <rect x="10" y="13" width="20" height="22" rx="9.5" fill="#FF4B4B" />
          <path d="M20 13 V7 C20 7, 24 6, 25 9" stroke="#58CC02" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M15 19 V28" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        </g>
      )}
    </svg>
  );
};

/**
 * Duolingo-Style Lineless Time-Slot Scene Icon
 */
export const SlotSceneIcon: React.FC<{ slotId: TimeSlotId; size?: number }> = ({
  slotId,
  size = 38,
}) => {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
      {slotId === 'morning_empty' && (
        <g>
          <circle cx="22" cy="23" r="10.5" fill="#FFC800" />
          <path d="M22 5 V9 M9 13 L12 16 M35 13 L32 16 M5 25 H9 M35 25 H39" stroke="#FF9600" strokeWidth="3" strokeLinecap="round" />
          <rect x="6" y="29" width="32" height="8" rx="4" fill="#1CB0F6" />
        </g>
      )}
      {slotId === 'breakfast' && (
        <g>
          <rect x="6" y="11" width="32" height="24" rx="9" fill="#FF9600" />
          <rect x="10" y="15" width="24" height="16" rx="6" fill="#FFF7E6" />
          <circle cx="22" cy="23" r="5.5" fill="#FFC800" />
        </g>
      )}
      {slotId === 'lunch' && (
        <g>
          <path d="M6 21 H38 C38 31, 31 38, 22 38 C13 38, 6 31, 6 21 Z" fill="#58CC02" />
          <circle cx="16" cy="17" r="5.5" fill="#FF9600" />
          <circle cx="27" cy="16" r="6" fill="#FFC800" />
        </g>
      )}
      {slotId === 'dinner' && (
        <g>
          <rect x="7" y="18" width="30" height="18" rx="9" fill="#1CB0F6" />
          <path d="M16 14 Q14 10 17 7 M23 14 Q21 10 24 7 M30 14 Q28 10 31 7" stroke="#84D8FF" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {slotId === 'bedtime' && (
        <g>
          <path d="M27 7 C17 8, 11 16, 12 25 C13 34, 21 39, 31 37 C23 34, 20 26, 21 19 C22 14, 24 10, 27 7 Z" fill="#CE82FF" />
          <circle cx="32" cy="14" r="3.5" fill="#FFC800" />
          <circle cx="35" cy="24" r="2.2" fill="#FFC800" />
        </g>
      )}
    </svg>
  );
};
