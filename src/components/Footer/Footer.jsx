import { ShieldCheck } from "lucide-react";
import styles from "./Footer.module.css";
import { getTranslations } from "../../services/i18n";

const COMPANY_NAME = "Plushini LLC";

export default function Footer({
  language = "en",
  companyName = COMPANY_NAME,
}) {
  const currentYear = new Date().getFullYear();
  const t = getTranslations(language);

  return (
    <footer className={styles.footer}>
      <div className={styles.left}>
        <ShieldCheck size={16} strokeWidth={2.2} />
        <span>
          © {currentYear} <span className={styles.company}>{companyName}</span>
        </span>
      </div>
      <div className={styles.right}>{t.allRightsReserved}</div>
    </footer>
  );
}
