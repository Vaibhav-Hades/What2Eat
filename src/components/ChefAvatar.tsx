import { useState } from 'react'

export default function ChefAvatar() {
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <div className="flex-shrink-0 w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-[#ffcf12]">
      {imgFailed ? (
        <span className="text-lg">👨‍🍳</span>
      ) : (
        <img
          src="/avatar/chef.png"
          alt="Chef"
          onError={() => setImgFailed(true)}
          className="w-8 h-8 object-contain"
        />
      )}
    </div>
  )
}
