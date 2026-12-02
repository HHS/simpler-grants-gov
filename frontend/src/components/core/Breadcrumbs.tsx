import {
  Breadcrumb,
  BreadcrumbBar,
  BreadcrumbLink,
} from "@trussworks/react-uswds";

export type Breadcrumb = {
  title: string;
  path?: string;
};

const microdata = {
  ol: {
    itemScope: true,
    itemType: "https://schema.org/BreadcrumbList",
  },
  li: {
    itemScope: true,
    itemProp: "itemListElement",
    itemType: "https://schema.org/ListItem",
  },
  a: {
    itemScope: true,
    itemProp: "item",
    itemType: "https://schema.org/WebPage",
  },
};

const Breadcrumbs = ({
  breadcrumbList,
  className,
}: {
  breadcrumbList: Breadcrumb[];
  className?: string;
}) => {
  const breadcrumArray = breadcrumbList.map((breadcrumbInfo, i) => {
    return (
      <Breadcrumb
        key={breadcrumbInfo.title + "-crumb"}
        current={i + 1 === breadcrumbList.length}
        {...microdata.li}
      >
        {breadcrumbInfo.path ? (
          <BreadcrumbLink
            href={breadcrumbInfo.path}
            itemID={breadcrumbInfo.path}
            {...microdata.a}
          >
            {}
            <span itemProp="name">{breadcrumbInfo.title}</span>
          </BreadcrumbLink>
        ) : (
          <span itemProp="name">{breadcrumbInfo.title}</span>
        )}
        <meta itemProp="position" content={(i + 1).toString()} />
      </Breadcrumb>
    );
  });

  return (
    <BreadcrumbBar
      listProps={{ ...microdata.ol }}
      data-testid="breadcrumb"
      // USWDS 3.14 wraps breadcrumbs by default. Keep the single truncated line, as
      // before (provisional decision pending design review)
      variant="truncate"
      className={className}
    >
      {breadcrumArray}
    </BreadcrumbBar>
  );
};

export default Breadcrumbs;
