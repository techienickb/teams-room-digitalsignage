import {
  Carousel,
  CarouselAnnouncerFunction,
  CarouselNav,
  CarouselNavButton,
  CarouselNavContainer,
  CarouselSlider,
  makeStyles,
  ProgressBar,
  tokens,
  typographyStyles,
} from "@fluentui/react-components";
import * as React from "react";
import { useCallback } from "react";
import { BannerCard } from "./Carousel";
import type IimageSrc from "./IimageSrc";

const getAnnouncement: CarouselAnnouncerFunction = (
  index: number,
  totalSlides: number,
) => {
  return `Carousel slide ${index + 1} of ${totalSlides}`;
};

const useClasses = makeStyles({
  bannerCard: {
    alignContent: "center",
    borderRadius: tokens.borderRadiusLarge,
    height: "calc(100vh - 4px)",
    overflow: "hidden",
    textAlign: "left",
    position: "relative",
  },
  cardContainer: {
    position: "absolute",
    left: "10%",
    top: "25%",
    backgroundColor: `color-mix(in srgb, ${tokens.colorNeutralBackground1} 70%, transparent)`,
  },
  title: {
    ...typographyStyles.title1,
  },
  subtext: {
    ...typographyStyles.body1,
  },
  container: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gridTemplateRows: "auto 1fr",
  },
  card: {
    display: "flex",
    flexDirection: "column",

    border: `${tokens.strokeWidthThicker} solid ${tokens.colorNeutralForeground3}`,
    borderRadius: tokens.borderRadiusMedium,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,

    padding: "10px",
    minHeight: "100px",
  },
  carousel: {
    flex: 1,
    padding: "20px",
  },
  controls: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",

    border: `${tokens.strokeWidthThicker} solid ${tokens.colorNeutralForeground3}`,
    borderBottom: "none",
    borderRadius: tokens.borderRadiusMedium,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,

    padding: "10px",
  },
  field: {
    flex: 1,
    gridTemplateColumns: "minmax(100px, max-content) 1fr",
  },
  dropdown: {
    maxWidth: "max-content",
  },
});

const Autoplay = ({ slides }: { slides: IimageSrc[] }) => {
  const classes = useClasses();
  const images = slides
    .filter((image) => image.end === undefined || new Date(image.end) > new Date())
    .filter((image) => image.start === undefined || new Date(image.start) < new Date());
  const [index, setIndex] = React.useState<number>(0);
  const [tick, setTick] = React.useState<number>(0);
  const activeIndex = index < images.length ? index : 0;

  const changeIndex = useCallback((i: number) => {
    setIndex(i);
    setTick(0);
  }, []);

  const intervalRun = useCallback(() => {
    setIndex((current) => current + 1 < images.length ? current + 1 : 0);
    setTick(0);
  }, [images.length]);

  React.useEffect(() => {
    const id = setInterval(() => {
      const t = tick < 30000 ? 100 + tick : 0;
      if (t === 0) intervalRun();
      setTick(t > 30000 ? 30000 : t);
    }, 100);
    return () => {
      clearInterval(id);
    };
  }, [intervalRun, tick]);

  return (
    <div className={classes.container}>
      <ProgressBar max={30000} value={tick} thickness="large" />
      {images.length > 0 && (
        <Carousel
          activeIndex={activeIndex}
          onActiveIndexChange={(_, d) => changeIndex(d.index)}
          motion="fade"
          groupSize={1}
          circular
          announcement={getAnnouncement}
        >
          <CarouselSlider>
            {images?.map((imageSrc, index) => (
              <BannerCard
                key={`image-${imageSrc.url}`}
                imageSrc={imageSrc}
                index={index}
                count={images?.length ?? 0}
              />
            ))}
          </CarouselSlider>
          <CarouselNavContainer
            layout="overlay-expanded"
            next={{ appearance: "secondary", "aria-label": "go to next" }}
            prev={{ appearance: "secondary", "aria-label": "go to prev" }}
          >
            <CarouselNav>
              {(index) => (
                <CarouselNavButton
                  aria-label={`Carousel Nav Button ${index}`}
                />
              )}
            </CarouselNav>
          </CarouselNavContainer>
        </Carousel>
      )}
    </div>
  );
};

export default Autoplay;
