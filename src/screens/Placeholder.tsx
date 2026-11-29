import { tr } from '../i18n';
export default function Placeholder({ id }: { id: string }) {
  return <div className="pg-stack" style={{ maxWidth: 640 }}><h1 className="pg-title">{tr("Coming soon")}</h1><p className="pg-sub">{tr("The “")}{id}{tr("” screen isn't built yet.")}</p></div>;
}
