import { GoogleIcon } from "@/assets/icons";

type Props = {
  text: string;
  onClick?: () => void | Promise<void>;
  disabled?: boolean;
};

export default function GoogleSigninButton({ text, onClick, disabled }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-3.5 rounded-lg border border-stroke bg-gray-2 p-[15px] font-medium hover:bg-opacity-50 dark:border-dark-3 dark:bg-dark-2 dark:hover:bg-opacity-50"
    >
      <GoogleIcon />
      {text} with Google
    </button>
  );
}
