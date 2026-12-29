# See https://aka.ms/customizecontainer to learn how to customize your debug container and how Visual Studio uses this Dockerfile to build your images for faster debugging.

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
USER app
WORKDIR /app
EXPOSE 8080
EXPOSE 8081

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["School_Management.API/School_Management.API.csproj", "School_Management.API/"]
RUN dotnet restore "./School_Management.API/School_Management.API.csproj"
COPY . .
WORKDIR "/src/School_Management.API"
RUN dotnet build "./School_Management.API.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./School_Management.API.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
# Cho user "app" quyền ghi log
USER root
RUN mkdir -p /app/Logs && chown app /app/Logs
USER app
ENTRYPOINT ["dotnet", "School_Management.API.dll"]
