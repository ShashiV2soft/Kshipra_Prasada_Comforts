FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["src/KshipraPrasada.Domain/KshipraPrasada.Domain.csproj", "src/KshipraPrasada.Domain/"]
COPY ["src/KshipraPrasada.Application/KshipraPrasada.Application.csproj", "src/KshipraPrasada.Application/"]
COPY ["src/KshipraPrasada.Infrastructure/KshipraPrasada.Infrastructure.csproj", "src/KshipraPrasada.Infrastructure/"]
COPY ["src/KshipraPrasada.API/KshipraPrasada.API.csproj", "src/KshipraPrasada.API/"]
RUN dotnet restore "src/KshipraPrasada.API/KshipraPrasada.API.csproj"
COPY . .
RUN dotnet publish "src/KshipraPrasada.API/KshipraPrasada.API.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 5000
ENTRYPOINT ["dotnet", "KshipraPrasada.API.dll"]
