import { Variants, HTMLMotionProps } from 'framer-motion';

/**
 * Shared motion configurations for tab transitions
 */
declare const tabContentVariants: Variants;
declare const tabMotionProps: HTMLMotionProps<"div">;
/**
 * Height animation wrapper props
 */
declare const tabHeightMotion: HTMLMotionProps<"div">;

export { tabContentVariants, tabHeightMotion, tabMotionProps };
