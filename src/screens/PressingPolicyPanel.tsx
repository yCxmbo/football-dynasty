import { normalizePressingPolicy, type PressingPolicy } from '../engine/pressing-traps';
import { tr } from '../i18n';
import TacticalSelect from './TacticalSelect';

export default function PressingPolicyPanel({value,onChange}:{value?:PressingPolicy;onChange:(c:Partial<PressingPolicy>)=>void}){
  const p=normalizePressingPolicy(value);
  return <div className="pressing-policy-grid">
    <TacticalSelect label={tr("Pressing trap")} value={p.trap} options={[
      {value:'none',label:tr("None")},{value:'central',label:tr("Central buildup")},{value:'wide',label:tr("Wide buildup")},
      {value:'left',label:tr("Opponent left flank")},{value:'right',label:tr("Opponent right flank")}
    ]} onChange={v=>onChange({trap:v as PressingPolicy['trap']})}/>
    <TacticalSelect label={tr("Opposition distribution")} value={p.distribution} options={[
      {value:'normal',label:tr("Normal")},{value:'force-long',label:tr("Pressure short distribution")}
    ]} onChange={v=>onChange({distribution:v as PressingPolicy['distribution']})}/>
    <TacticalSelect label={tr("Pressing trigger")} value={p.trigger} options={[
      {value:'none',label:tr("None")},{value:'poor-control',label:tr("Poor ball control"),detail:tr("Target players with weaker first touch and composure.")},
      {value:'short-build-up',label:tr("Short buildup"),detail:tr("Activate against opponents using short passing.")},
      {value:'fatigued',label:tr("Tired opponents"),detail:tr("Increase pressure on players below 75% condition.")}
    ]} onChange={v=>onChange({trigger:v as PressingPolicy['trigger']})}/>
    <TacticalSelect label={tr("Pressing commitment")} value={p.commitment} options={[
      {value:'controlled',label:tr("Controlled"),detail:tr("Less pressure, lower fatigue and transition risk.")},
      {value:'balanced',label:tr("Balanced")},{value:'aggressive',label:tr("Aggressive"),detail:tr("More pressure, more fatigue and transition risk.")}
    ]} onChange={v=>onChange({commitment:v as PressingPolicy['commitment']})}/>
  </div>;
}
