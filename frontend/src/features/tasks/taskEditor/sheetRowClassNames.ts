import styles from './taskEditor.module.css'

/** One 44 px row per option: the label fills the row, so a touch anywhere picks it. */
export const ROW_CLASS_NAMES = {
  root: styles.sheetOption,
  body: styles.sheetOptionBody,
  labelWrapper: styles.sheetOptionLabelWrapper,
  label: styles.sheetOptionLabel,
}
