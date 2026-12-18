module.exports = {
    organizationId: "",
    key: "",
    host: "",
    sources: [
        {
            array: "files",
            object: {
                name: "index.html",
                path: "/docs/service-worker",
                pathname: "/docs/service-worker/index.html",
                src: "{{./docs/index.html}}",
                host: ["CoCreateJS.com", "general.CoCreateJS.com"],
                directory: "service-worker",
                "content-type": "{{content-type}}",
                public: "true"
            }
        }
    ]
};
