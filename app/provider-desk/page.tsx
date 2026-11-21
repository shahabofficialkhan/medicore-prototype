import { ProviderFrame } from "../provider-frame";
import { ProviderDesk } from "./provider-desk";
import styles from "../provider-ui.module.css";

export default function ProviderDeskPage() {
  return (
    <ProviderFrame>
      <h1>Provider desk</h1>
      <p className={styles.muted}>Set up and edit a fictional doctor or hospital profile.</p>
      <ProviderDesk />
    </ProviderFrame>
  );
}
