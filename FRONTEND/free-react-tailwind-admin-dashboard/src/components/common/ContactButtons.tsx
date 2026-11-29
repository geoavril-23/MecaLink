import React from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuMail, LuMessageCircle, LuPhone } from 'react-icons/lu';
import { toWhatsAppNumber } from '../../utils/mechanics';

interface ContactButtonsProps {
  name: string;
  phone?: string | null;
  email?: string | null;
}

const base = 'flex h-10 w-10 items-center justify-center rounded-full text-white shadow-sm transition';

/** Boutons Appel, WhatsApp, SMS et Email. Un bouton n'apparaît que si le contact existe. */
const ContactButtons: React.FC<ContactButtonsProps> = ({ name, phone, email }) => {
  const number = phone?.replace(/[^\d+]/g, '') ?? '';
  const mail = email?.trim() ?? '';

  const links = [
    number && { label: 'Appeler', href: `tel:${number}`, Icon: LuPhone, color: 'bg-emerald-600 hover:bg-emerald-700' },
    number && { label: 'WhatsApp', href: `https://wa.me/${toWhatsAppNumber(number)}`, Icon: FaWhatsapp, color: 'bg-[#25D366] hover:bg-[#1ebe5d]', external: true },
    number && { label: 'SMS', href: `sms:${number}`, Icon: LuMessageCircle, color: 'bg-indigo-600 hover:bg-indigo-700' },
    mail && { label: 'Email', href: `mailto:${mail}`, Icon: LuMail, color: 'bg-slate-700 hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500' },
  ].filter((l) => !!l);

  if (links.length === 0) {
    return <span className="text-xs text-slate-400">Aucun contact renseigné</span>;
  }

  return (
    <div className="flex items-center gap-2">
      {links.map(({ label, href, Icon, color, ...rest }) => (
        <a
          key={label}
          href={href}
          title={`${label} ${name}`}
          aria-label={`${label} ${name}`}
          {...('external' in rest ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className={`${base} ${color}`}
        >
          {/* couleur forcée : les popups de la carte colorent les liens en bleu */}
          <Icon aria-hidden="true" className="h-4 w-4 text-white" />
        </a>
      ))}
    </div>
  );
};

export default ContactButtons;
