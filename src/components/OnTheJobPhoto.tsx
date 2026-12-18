import Image from "next/image";

/**
 * Real job photo, shared by the homepage and About page. The 4:3 mobile crop
 * is anchored left so the truck, the spray, and the Buick sign all stay in.
 */
export function OnTheJobPhoto({
  sizes,
  className = "",
}: {
  sizes: string;
  className?: string;
}) {
  return (
    <figure className={className}>
      <Image
        src="/on-the-job-buick-building.jpg"
        alt="Great White Pressure Washing spraying down the brick front of the historic Buick Building in Mobile, with the company truck and trailer parked at the curb"
        width={1680}
        height={945}
        sizes={sizes}
        className="aspect-[4/3] w-full rounded-lg object-cover object-[10%_50%] shadow-lg sm:aspect-video"
      />
      <figcaption className="mt-3 text-sm text-loam">
        On the job at Mobile&apos;s historic Buick Building, a 1920s auto
        dealership that now houses offices.
      </figcaption>
    </figure>
  );
}
