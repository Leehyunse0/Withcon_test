import PresentationCarousel from "@/components/PresentationCarousel";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <div className={styles.glow} />

      <div className={styles.hero}>
        <h1 className={styles.heroTitle}>PREDIVE</h1>
        <p className={styles.heroSubtitle}>Dive into your flow, before the stage.</p>
      </div>

      <div className={styles.uploadCard}>
        <p className={styles.uploadHint}>
          여기로 파일을 드래그하거나
          <br />
          아래 버튼을 눌러 파일을 업로드하세요
        </p>
        <button className={styles.uploadButton}>+ 발표 자료 업로드</button>
      </div>

      <div className={styles.carouselSection}>
        <PresentationCarousel />
      </div>
    </div>
  );
}
